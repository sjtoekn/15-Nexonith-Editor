# Nexonith Editor

**A free, local-first desktop workspace for notes and code.**

Built with Tauri 2, React and TypeScript. Early release (0.1.0), for macOS on
Apple Silicon. Windows and Linux are future goals.

## Features

- Rich-text notes with checklists, tables, links and images; Markdown import and export.
- Folders, pin, favorite, search and Trash.
- Code editor with syntax highlighting, find and replace, and file and folder opening.
- Autosave, daily backups and restore.
- Works offline. No account, analytics or cloud service.

See the [User Guide](docs/USER_GUIDE.md).

## Development

```bash
npm install
npm run tauri dev     # run the app
npm test              # tests (Node.js 24)
npm run build         # type-check and build the frontend
npm run tauri build   # .app and .dmg in src-tauri/target/release/bundle/
```

Read [Architecture](docs/ARCHITECTURE.md), [Conventions](docs/CONVENTIONS.md) and
[Data storage](docs/DATA_STORAGE.md) before changing the code.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

Copyright (C) 2026 wadiya

This program is free software: you can redistribute it and/or modify it under
the terms of version 3 of the GNU General Public License as published by the Free
Software Foundation. It is distributed without any warranty; without even the
implied warranty of merchantability or fitness for a particular purpose.
See [LICENSE](LICENSE).

Third-party libraries keep their own licenses.
