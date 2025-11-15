#!/usr/bin/env node
import path from 'node:path';

import { Command } from 'commander';

import { exportAnytypeWorkspace } from './exporters/anytype-exporter.js';
import { parseUpnoteArchive } from './parsers/upnote-parser.js';
import { sanitizeNotes } from './sanitizers/note-sanitizer.js';
import type { CliOptions } from './types.js';
import { createLogger } from './utils/logger.js';

const DEFAULT_DESTINATION = 'scratch/output';
const DEFAULT_TARGET = './anytype-export';

const program = new Command();

program
  .name('upnote-to-anytype')
  .description('Convert an exported UpNote archive into an Anytype-ready workspace.')
  .requiredOption('--input <path>', 'Path to the UpNote .zip or folder export')
  .option('--target <path>', 'Folder inside the Anytype vault that receives content', DEFAULT_TARGET)
  .option(
    '--destination <path>',
    'Absolute or relative path where the workspace is staged',
    DEFAULT_DESTINATION
  )
  .option('--overwrite', 'Allow deleting the destination directory before writing', false)
  .option('--dry-run', 'Plan the conversion without writing files', false)
  .option('--verbose', 'Print verbose logs', false);

const toCliOptions = (raw: Record<string, unknown>): CliOptions => {
  return {
    input: String(raw.input),
    target: String(raw.target ?? DEFAULT_TARGET),
    destination: String(raw.destination ?? DEFAULT_DESTINATION),
    overwrite: Boolean(raw.overwrite),
    dryRun: Boolean(raw.dryRun),
    verbose: Boolean(raw.verbose)
  };
};

const run = async (): Promise<void> => {
  const parsed = program.parse(process.argv);
  const options = toCliOptions(parsed.opts());
  const logger = createLogger(options.verbose);

  logger.info(`Reading UpNote export from ${options.input}`);
  const parsedNotes = await parseUpnoteArchive(options.input);
  logger.info(`Parsed ${parsedNotes.length} notes`);

  const sanitized = sanitizeNotes(parsedNotes);
  logger.info(`Sanitized ${sanitized.notes.length} notes`);

  const stats = await exportAnytypeWorkspace(sanitized.notes, {
    destination: path.resolve(options.destination),
    target: options.target,
    overwrite: options.overwrite,
    dryRun: options.dryRun,
    logger
  });

  if (options.dryRun) {
    logger.info(`Dry-run complete. Would write ${stats.notes} notes (${stats.attachments} attachments).`);
    return;
  }

  logger.info(
    `Exported ${stats.notes} notes and ${stats.attachments} attachments to ${stats.destination}`
  );
};

run().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : error);
  process.exit(1);
});
