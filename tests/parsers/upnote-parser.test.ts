import path from 'node:path';

import { parseUpnoteArchive } from '../../src/parsers/upnote-parser.js';

describe('parsers/upnote-parser', () => {
  const sampleDir = path.resolve('fixtures/sample');
  const sampleZip = path.resolve('fixtures/sample.zip');

  it('parses a directory export', async () => {
    const notes = await parseUpnoteArchive(sampleDir);
    expect(notes).toHaveLength(3);

    const byId = Object.fromEntries(notes.map((note) => [note.id, note]));
    const journal = byId['note-1'];
    expect(journal?.folder).toEqual(['Journal']);
    expect(journal?.attachments).toHaveLength(1);

    const recipe = byId['note-2'];
    expect(recipe?.folder).toEqual(['Projects', 'Recipes']);
    expect(recipe?.attachments[0]?.data.toString()).toContain('attachment file');
  });

  it('parses a zip export', async () => {
    const notes = await parseUpnoteArchive(sampleZip);
    expect(notes.map((note) => note.id)).toContain('note-3');
  });
});
