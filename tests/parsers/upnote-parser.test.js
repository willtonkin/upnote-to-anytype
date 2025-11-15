import path from 'node:path';
import { parseUpnoteArchive } from '../../src/parsers/upnote-parser.js';
describe('parsers/upnote-parser', () => {
    const sampleDir = path.resolve('fixtures/sample');
    const sampleZip = path.resolve('fixtures/sample.zip');
    it('parses a directory export', async () => {
        const notes = await parseUpnoteArchive(sampleDir);
        expect(notes).toHaveLength(3);
        expect(notes[0].attachments[0].data.toString()).toContain('attachment');
    });
    it('parses a zip export', async () => {
        const notes = await parseUpnoteArchive(sampleZip);
        expect(notes.map((note) => note.id)).toContain('note-2');
    });
});
//# sourceMappingURL=upnote-parser.test.js.map