# upnote-to-anytype

CLI for converting sanitized UpNote exports into Anytype-ready workspaces.

## Quick start

```bash
npm install
npm run dev -- --input fixtures/sample.zip --destination scratch/demo --overwrite
```

## Exporting from UpNote

1. Go to File / export all notes 
2. Select "Includes additional data such as creation date, updated date, and notebook names"
3. Export to markdown

## Importing into Anytype

1. Go to File / import to space
2. Select "Obsidian"
3. "import files"
4. Select the folder of markdown files you want to import

## Scripts

- `npm run dev` - execute the CLI directly from TypeScript using tsx.
- `npm run build` - compile the CLI into `dist/`.
- `npm test` - run the Vitest suite (use `-- --coverage` for coverage reports).
- `npm run lint` - run ESLint + Prettier via the flat config.

## Fixtures

Synthetic fixtures live in `fixtures/`. `fixtures/sample/` mirrors an UpNote Markdown export (folders
of `.md` files with sibling `<note>.assets/` attachment directories) and `fixtures/sample.zip` is the
compressed variant consumed by the parser smoke tests.
