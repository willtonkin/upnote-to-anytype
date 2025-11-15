import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import AdmZip from 'adm-zip';

import type { ParsedAttachment, ParsedNote, RawAttachment, RawNote } from '../types.js';

const NOTES_FILENAME = 'notes.json';

type ArchivePayload = {
  notes: RawNote[];
};

const parseAttachment = (attachment: RawAttachment): ParsedAttachment => {
  return {
    originalName: attachment.name,
    mimeType: attachment.mimeType,
    data: Buffer.from(attachment.data, 'base64')
  };
};

const parseNote = (note: RawNote): ParsedNote => {
  return {
    id: note.id,
    title: note.title,
    content: note.content,
    tags: note.tags ?? [],
    folder: note.folder ?? [],
    attachments: (note.attachments ?? []).map(parseAttachment),
    createdAt: note.createdAt ? new Date(note.createdAt) : undefined,
    updatedAt: note.updatedAt ? new Date(note.updatedAt) : undefined
  };
};

const readFromDirectory = async (inputPath: string): Promise<string> => {
  const notesPath = path.join(inputPath, NOTES_FILENAME);
  return readFile(notesPath, 'utf8');
};

const readFromZip = (inputPath: string): string => {
  const zip = new AdmZip(inputPath);
  const entry = zip.getEntry(NOTES_FILENAME);
  if (!entry) {
    throw new Error(`Unable to locate ${NOTES_FILENAME} in ${inputPath}`);
  }

  return zip.readAsText(entry);
};

export const parseUpnoteArchive = async (inputPath: string): Promise<ParsedNote[]> => {
  const absolutePath = path.resolve(inputPath);
  let raw: string;

  if (absolutePath.endsWith('.zip')) {
    raw = readFromZip(absolutePath);
  } else {
    raw = await readFromDirectory(absolutePath);
  }

  const payload = JSON.parse(raw) as ArchivePayload;
  return payload.notes.map(parseNote);
};
