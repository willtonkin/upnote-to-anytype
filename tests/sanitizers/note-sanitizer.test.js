import { Buffer } from 'node:buffer';
import { sanitizeNotes } from '../../src/sanitizers/note-sanitizer.js';
describe('sanitizers/note-sanitizer', () => {
    const rawNotes = [
        {
            id: 'alpha',
            title: 'Recipe Idea',
            content: '<p>Call [[Daily Journal 01/01]].</p>',
            tags: ['cooking'],
            folder: ['Projects', 'Recipes'],
            attachments: [
                {
                    originalName: 'diagram.png',
                    mimeType: 'image/png',
                    data: Buffer.from('file')
                }
            ],
            createdAt: new Date('2024-01-01T00:00:00.000Z'),
            updatedAt: new Date('2024-01-01T12:00:00.000Z')
        },
        {
            id: 'beta',
            title: 'Daily Journal 01/01',
            content: 'Duplicate [Recipe Idea](Recipe%20Idea.md).',
            tags: [],
            folder: [],
            attachments: [],
            createdAt: new Date('2024-01-02T00:00:00.000Z'),
            updatedAt: new Date('2024-01-02T00:00:00.000Z')
        },
        {
            id: 'gamma',
            title: 'Daily Journal 01/01',
            content: 'Plain note',
            tags: [],
            folder: [],
            attachments: [],
            createdAt: undefined,
            updatedAt: undefined
        }
    ];
    it('deduplicates slugs and rewrites links', () => {
        const { notes } = sanitizeNotes(rawNotes);
        const first = notes[0];
        expect(first.slug).toBe('recipe-idea');
        expect(first.attachments[0].filename).toBe('recipe-idea-diagram.png');
        const duplicateSlugs = notes.filter((note) => note.slug.startsWith('daily-journal-01-01'));
        expect(duplicateSlugs).toHaveLength(2);
        expect(new Set(duplicateSlugs.map((note) => note.slug)).size).toBe(2);
        expect(first.content).toContain('[[Daily Journal 01/01]]');
        const second = notes.find((note) => note.id === 'beta');
        expect(second?.content).toContain('(recipe-idea.md)');
    });
});
//# sourceMappingURL=note-sanitizer.test.js.map