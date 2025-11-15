# Fixtures

The `sample` directory mimics an UpNote “Export to Markdown” bundle: nested folders that contain
`.md` files plus per-note attachment folders (e.g., `Note.assets/diagram.png`). Running
`npm run update-fixtures` re-compresses this directory into `sample.zip`, which the CLI consumes for
smoke tests. The notes and attachments are synthetic to keep the repo shareable.
