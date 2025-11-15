import { mkdtemp, readFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';
import { exportAnytypeWorkspace } from '../../src/exporters/anytype-exporter.js';
const noopLogger = {
    debug: () => { },
    info: () => { },
    warn: () => { },
    error: () => { }
};
describe('exporters/anytype-exporter', () => {
    const sampleNote = {
        id: 'alpha',
        title: 'Alpha Note',
        content: 'Body',
        tags: ['tag'],
        folder: ['alpha'],
        pathSegments: ['alpha'],
        slug: 'alpha-note',
        attachments: [
            {
                originalName: 'diagram.png',
                filename: 'alpha-diagram.png',
                data: Buffer.from('file'),
                mimeType: 'image/png'
            }
        ],
        createdAt: new Date('2024-01-01T00:00:00.000Z'),
        updatedAt: new Date('2024-01-01T00:00:00.000Z')
    };
    it('writes notes and attachments to disk', async () => {
        const destination = await mkdtemp(path.join(tmpdir(), 'upnote-anytype-'));
        const stats = await exportAnytypeWorkspace([sampleNote], {
            destination,
            target: 'vault',
            dryRun: false,
            overwrite: true,
            logger: noopLogger
        });
        expect(stats.notes).toBe(1);
        expect(stats.attachments).toBe(1);
        const notePath = path.join(destination, 'vault', 'alpha', 'alpha-note.md');
        const contents = await readFile(notePath, 'utf8');
        expect(contents).toContain('Alpha Note');
        await rm(destination, { recursive: true, force: true });
    });
    it('skips filesystem writes when dryRun=true', async () => {
        const destination = await mkdtemp(path.join(tmpdir(), 'upnote-anytype-dry-'));
        const stats = await exportAnytypeWorkspace([sampleNote], {
            destination,
            target: 'vault',
            dryRun: true,
            overwrite: false,
            logger: noopLogger
        });
        expect(stats.notes).toBe(1);
        expect(stats.destination).toContain('vault');
        await rm(destination, { recursive: true, force: true });
    });
});
//# sourceMappingURL=anytype-exporter.test.js.map