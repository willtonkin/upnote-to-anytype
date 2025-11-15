# Repository Guidelines

This terminal app ingests an exported UpNote archive (a folder of Markdown files, optionally zipped), sanitizes every note, and stages an Anytype-ready workspace. Keep changes incremental so the sanitization rules remain auditable.

## Project Structure & Module Organization
- `src/index.ts` bootstraps the CLI (argument parsing, logging setup) and hands control to the conversion pipeline.
- `src/parsers/` walks the UpNote `.zip` or directory export (which mirrors an Obsidian-style folder of Markdown files plus attachments) and normalizes metadata into plain objects.
- `src/sanitizers/` holds the redaction and content cleanup utilities (HTML stripping, attachment renaming, emoji normalization).
- `src/exporters/` maps sanitized objects into Anytype collections and writes them under `scratch/`.
- `fixtures/` stores redactable sample exports plus Anytype templates for regression testing; keep personal notes out of Git.
- `tests/` mirrors `src/` and contains Vitest specs plus helpers in `tests/utils/`.

## Build, Test, and Development Commands
- `npm install` — install dependencies (Node 20+). Run after cloning or pulling lockfile changes.
- `npm run dev -- --input fixtures/sample.zip --destination scratch/demo --overwrite` — execute the CLI locally against a fixture using the same flags exposed to end users.
- `npm run build` — compile TypeScript to ESM in `dist/` for distribution.
- `npm test` — run the Vitest suite; add `--runInBand` when debugging filesystem-sensitive specs.
- `npm run lint` — run ESLint + Prettier; append `-- --fix` before committing.

## CLI Options
- `--input` (required): path to the UpNote `.zip` or directory export folder containing raw Markdown notes.
- `--destination`: absolute or relative path where the processed Obsidian-style tree is written; the CLI writes directly inside this directory, which must be empty unless `--overwrite` is passed.
- `--overwrite`: allow the CLI to delete the destination directory before writing; without it we fail fast to prevent accidental data loss.
- `--dry-run`: compose the conversion plan, log detected duplicates, and exit without touching disk.
- `--verbose`: surface per-file actions, applied sanitizers, and link rewrites to aid debugging.

## Coding Style & Naming Conventions
Use strict TypeScript with ES2022 modules. Files are kebab-case, exported symbols camelCase, and interfaces/classes PascalCase. Keep functions pure where possible and separate IO from transformations (e.g., parse → sanitize → export). Document cross-module utilities with short JSDoc. Prefer dependency injection over hidden singletons.

## Testing Guidelines
Vitest drives the suite; each module gets a co-located `*.test.ts` under `tests/`. Describe blocks follow the path (`describe('sanitizers/attachmentRenamer', ...)`). Provide fixture-based regression tests for every new parser or sanitizer and enforce >90% statement coverage via `npm test -- --coverage`.

## Commit & Pull Request Guidelines
Follow Conventional Commits (`feat: sanitize embeds`). Reference issues in the body (`Refs #5`). PRs must include: summary of behavior change, sanitized sample output (path or command), and any migration notes for fixture formats. Request review before merge; unresolved TODOs require linked issues.

## Sanitization & Security Tips
- Never commit raw exports; drop them in `.gitignored` `scratch/`. When logging, redact titles and payload snippets by default. Keep secret config in `.env.local` and load it through `dotenv`. Validate upstream imports by re-running `npm run dev` on `fixtures/sample.zip` before merging.
- De-duplicate filenames before emitting Obsidian-compatible output: scan the tree for duplicate basenames, delete redundant files when their contents match (keep the copy in the deepest subfolder), and otherwise rename duplicates with a `#{index}` suffix while recording a lookup map.
- After renaming, rewrite all Markdown links (`[[note]]`, `[text](note.md)`) using the lookup map; skip updates when a reference is ambiguous to avoid corrupting links.
