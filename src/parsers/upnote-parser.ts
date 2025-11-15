import { mkdtemp, readdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';

import AdmZip from 'adm-zip';
import matter from 'gray-matter';

import type { ParsedAttachment, ParsedNote } from '../types.js';

interface PreparedInput {
  root: string;
  cleanup?: () => Promise<void>;
}

const MARKDOWN_EXTENSION = '.md';

const prepareInput = async (inputPath: string): Promise<PreparedInput> => {
  const absolutePath = path.resolve(inputPath);

  if (absolutePath.toLowerCase().endsWith('.zip')) {
    const tempDir = await mkdtemp(path.join(tmpdir(), 'upnote-anytype-'));
    const zip = new AdmZip(absolutePath);
    zip.extractAllTo(tempDir, true);

    return {
      root: tempDir,
      cleanup: () => rm(tempDir, { recursive: true, force: true })
    };
  }

  return { root: absolutePath };
};

const collectMarkdownFiles = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (entry.name.startsWith('.')) {
      continue;
    }

    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name.endsWith('.assets')) {
        continue;
      }

      files.push(...(await collectMarkdownFiles(fullPath)));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(MARKDOWN_EXTENSION)) {
      files.push(fullPath);
    }
  }

  return files.sort();
};

const collectAttachmentFiles = async (dir: string): Promise<string[]> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await collectAttachmentFiles(fullPath)));
    } else if (entry.isFile()) {
      files.push(fullPath);
    }
  }

  return files;
};

const attachmentsForNote = async (notePath: string): Promise<ParsedAttachment[]> => {
  const directory = path.dirname(notePath);
  const basename = path.basename(notePath, path.extname(notePath));
  const attachmentsDir = path.join(directory, `${basename}.assets`);

  try {
    const stats = await stat(attachmentsDir);
    if (!stats.isDirectory()) {
      return [];
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return [];
    }

    throw error;
  }

  const files = await collectAttachmentFiles(attachmentsDir);
  return Promise.all(
    files.map(async (filePath) => ({
      originalName: path.relative(attachmentsDir, filePath),
      data: await readFile(filePath),
      mimeType: undefined
    }))
  );
};

const parseDate = (value: unknown): Date | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  const timestamp = new Date(value);
  return Number.isNaN(timestamp.getTime()) ? undefined : timestamp;
};

const toStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is string => typeof item === 'string');
};

const deriveTitle = (dataTitle: unknown, fallback: string, content: string): string => {
  if (typeof dataTitle === 'string' && dataTitle.trim().length > 0) {
    return dataTitle.trim();
  }

  const headingMatch = content.match(/^#\s+(.+)$/m);
  if (headingMatch) {
    return headingMatch[1].trim();
  }

  return fallback;
};

const parseMarkdownFile = async (filePath: string, root: string): Promise<ParsedNote> => {
  const raw = await readFile(filePath, 'utf8');
  const parsed = matter(raw);
  const data = (parsed.data ?? {}) as Record<string, unknown>;
  const relativePath = path.relative(root, filePath);
  const directory = path.dirname(relativePath);
  const folderSegments = directory === '.' ? [] : directory.split(path.sep).filter(Boolean);

  const title = deriveTitle(data.title, path.basename(filePath, path.extname(filePath)), parsed.content);
  const id = typeof data.id === 'string' && data.id.trim().length > 0
    ? data.id
    : relativePath.replace(/\.md$/i, '');

  const attachments = await attachmentsForNote(filePath);

  return {
    id,
    title,
    content: parsed.content.trim(),
    tags: toStringArray(data.tags),
    folder: folderSegments,
    attachments,
    createdAt: parseDate(data.createdAt),
    updatedAt: parseDate(data.updatedAt)
  };
};

export const parseUpnoteArchive = async (inputPath: string): Promise<ParsedNote[]> => {
  const prepared = await prepareInput(inputPath);
  try {
    const files = await collectMarkdownFiles(prepared.root);
    const notes = await Promise.all(files.map((filePath) => parseMarkdownFile(filePath, prepared.root)));
    return notes;
  } finally {
    if (prepared.cleanup) {
      await prepared.cleanup();
    }
  }
};
