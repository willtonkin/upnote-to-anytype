import { mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type { ExportStats, SanitizedNote } from '../types.js';
import type { Logger } from '../utils/logger.js';

export interface ExportOptions {
  destination: string;
  target: string;
  overwrite: boolean;
  dryRun: boolean;
  logger: Logger;
}

const ensureDestination = async (destination: string, overwrite: boolean): Promise<void> => {
  try {
    const current = await stat(destination);
    if (!current.isDirectory()) {
      throw new Error(`Destination ${destination} is not a directory`);
    }

    const contents = await readdir(destination);
    if (contents.length > 0) {
      if (!overwrite) {
        throw new Error(`Destination ${destination} is not empty. Pass --overwrite to continue.`);
      }

      await rm(destination, { recursive: true, force: true });
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      throw error;
    }
  }

  await mkdir(destination, { recursive: true });
};

const formatFrontmatter = (note: SanitizedNote): string => {
  const lines = [
    '---',
    `id: ${note.id}`,
    `title: ${JSON.stringify(note.title)}`,
    note.tags.length ? 'tags:\n' + note.tags.map((tag) => `  - ${JSON.stringify(tag)}`).join('\n') : 'tags: []',
    note.createdAt ? `createdAt: ${note.createdAt.toISOString()}` : undefined,
    note.updatedAt ? `updatedAt: ${note.updatedAt.toISOString()}` : undefined,
    '---'
  ].filter(Boolean);

  return `${lines.join('\n')}\n\n`;
};

const writeNote = async (workspaceRoot: string, note: SanitizedNote): Promise<number> => {
  const dir = path.join(workspaceRoot, ...note.pathSegments);
  await mkdir(dir, { recursive: true });
  const notePath = path.join(dir, `${note.slug}.md`);
  const frontmatter = formatFrontmatter(note);
  await writeFile(notePath, `${frontmatter}${note.content}\n`);

  if (note.attachments.length === 0) {
    return 0;
  }

  const attachmentsDir = path.join(dir, `${note.slug}-attachments`);
  await mkdir(attachmentsDir, { recursive: true });

  await Promise.all(
    note.attachments.map((attachment) => {
      const attachmentPath = path.join(attachmentsDir, attachment.filename);
      return writeFile(attachmentPath, attachment.data);
    })
  );

  return note.attachments.length;
};

export const exportAnytypeWorkspace = async (
  notes: SanitizedNote[],
  options: ExportOptions
): Promise<ExportStats> => {
  const destination = path.resolve(options.destination);
  const workspaceRoot = path.join(destination, options.target);

  if (options.dryRun) {
    const attachmentCount = notes.reduce((total, note) => total + note.attachments.length, 0);
    return {
      notes: notes.length,
      attachments: attachmentCount,
      destination: workspaceRoot
    };
  }

  await ensureDestination(destination, options.overwrite);
  await mkdir(workspaceRoot, { recursive: true });

  let attachmentsWritten = 0;
  for (const note of notes) {
    const count = await writeNote(workspaceRoot, note);
    attachmentsWritten += count;
    options.logger.debug(`Wrote ${note.slug}.md (${count} attachments)`);
  }

  options.logger.info(`Finished writing workspace to ${workspaceRoot}`);

  return {
    notes: notes.length,
    attachments: attachmentsWritten,
    destination: workspaceRoot
  };
};
