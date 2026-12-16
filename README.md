# Nexonith Editor

**A local-first desktop workspace for notes and code.**

> Project status: Early development. The current repository contains the initial Tauri + React application scaffold. The planned editing features are not implemented yet.

## Vision

Nexonith Editor is planned as a free, offline-first desktop application that brings three workflows into one workspace:

- **Simple Notes** — quick plain-text notes.
- **Advanced Notes** — formatted notes with rich-text and Markdown support.
- **Code Editor** — editing programming and structured-text files.

The initial target is macOS on Apple Silicon. Windows and Linux are future platform goals.

## Current status

### Implemented / verified
- Tauri 2 application scaffold.
- React + TypeScript frontend scaffold.
- Vite development/build setup.
- Rust application scaffold.
- Initial desktop application launch verified.
- Git repository initialized and first commit pushed to GitHub.

### Planned — not implemented yet
- Simple Notes and note organization.
- Rich-text / Markdown editing.
- Code editing features and syntax highlighting.
- SQLite persistence and local file operations.
- Autosave, recovery, backup and restore.
- macOS DMG release packaging.

See [Development Plan](docs/DEVELOPMENT_PLAN.md), [Architecture](docs/ARCHITECTURE.md), and [Changelog](docs/CHANGELOG.md).

## Technology

| Area | Technology | Status |
|---|---|---|
| Desktop framework | Tauri 2 | Scaffold present |
| Frontend | React 19 + TypeScript | Scaffold present |
| Build tool | Vite | Configured |
| Native layer | Rust | Scaffold present |
| Package manager | npm | In use |
| Code editor engine | CodeMirror 6 | Proposed |
| Rich-text editor | TipTap | Proposed |
| Database | SQLite | Planned; not integrated |

## Development environment

The initial development environment was verified on a Mac with Apple Silicon:

- macOS 26.6.2
- Node.js 24.19.0
- npm 11.17.0
- Rust 1.99.1
- Cargo 1.99.1

Versions may differ on other machines.

## Getting started

Install dependencies:

```bash
npm install
```

Run the desktop application in development mode:

```bash
npm run tauri dev
```

Build and type-check the frontend:

```bash
npm run build
```

Build the Tauri application bundle:

```bash
npm run tauri build
```

Check the build output for the actual generated bundle location.

## Repository layout

```text
.
├── docs/
│   ├── DEVELOPMENT_PLAN.md
│   ├── ARCHITECTURE.md
│   └── CHANGELOG.md
├── public/
├── src/
│   ├── App.tsx
│   ├── App.css
│   ├── main.tsx
│   └── assets/
├── src-tauri/
│   ├── capabilities/
│   ├── src/
│   ├── icons/
│   ├── Cargo.toml
│   └── tauri.conf.json
├── package.json
└── package-lock.json
```

This describes the current scaffold plus the documentation files. Future feature directories should be added when their features are implemented.

## Product and package naming

The GitHub repository is named `15-Nexonith-Editor`. The current npm package name, Tauri product name, Rust package name, and window title still use `universal-editor`. These identifiers have intentionally not been renamed as part of the documentation update. Confirm the final product naming before changing application metadata.

## Privacy and safety direction

The product direction is local-first and offline-capable. Basic editing should not require an account or cloud service. Do not add analytics or personal-data collection without an explicit product decision. Imported files must be treated as untrusted, and arbitrary user code must not be executed in the initial release.

## Contributing and project handover

Before making changes:

1. Read `docs/DEVELOPMENT_PLAN.md` and `docs/ARCHITECTURE.md`.
2. Check `git status`.
3. Inspect existing source code before replacing it.
4. Make small, focused changes.
5. Run relevant checks after each change.
6. Update `docs/CHANGELOG.md` when implementation status changes.

Do not mark planned features as complete until they are implemented and tested.

## License

No license has been selected yet. All rights reserved by default unless and until a license is added to this repository.
