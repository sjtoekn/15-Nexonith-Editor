# Nexonith Editor — Architecture

**Status:** Initial architecture proposal based on the existing project scaffold and approved development plan.  
**Last updated:** 16 December 2026

## 1. Purpose

This document describes the current technical foundation and the intended architecture for Nexonith Editor. It distinguishes verified implementation from planned design. Proposed components must not be treated as already implemented.

## 2. Current architecture

The repository currently contains a Tauri 2 desktop scaffold:

```text
React + TypeScript UI
        |
        | Tauri JavaScript API / invoke
        v
Tauri 2 runtime
        |
        v
Rust application
```

Verified current files include:

- `src/main.tsx` — React application entry point.
- `src/App.tsx` — current Tauri starter screen and sample `greet` invocation.
- `src/App.css` — starter styles.
- `src-tauri/src/lib.rs` — Rust/Tauri library entry point.
- `src-tauri/src/main.rs` — native application entry point.
- `src-tauri/tauri.conf.json` — Tauri application configuration.
- `src-tauri/Cargo.toml` — Rust package and dependencies.
- `src-tauri/capabilities/default.json` — default capability configuration.

The current screen is still the generated Tauri + React welcome screen. The planned note and code-editing workflows have not yet been implemented.

## 3. Technology decisions

| Layer | Technology | Current state |
|---|---|---|
| Desktop shell | Tauri 2 | Scaffold present |
| UI | React 19 | Scaffold present |
| Language | TypeScript | Scaffold present |
| Frontend build | Vite | Configured |
| Native layer | Rust | Scaffold present |
| Package manager | npm | In use |
| Code editor | CodeMirror 6 | Proposed; not installed/verified |
| Rich-text editor | TipTap | Proposed; not installed/verified |
| Database | SQLite | Planned; not integrated |
| Distribution | macOS DMG | Planned |

Check compatibility with the installed toolchain before adding dependencies.

## 4. Intended application layers

The following is the target design, not the current folder structure.

### 4.1 Presentation layer

React components should own the user interface:

- Application shell and navigation.
- Document and folder browser.
- Editor workspace and tabs.
- Toolbars, dialogs, settings and status indicators.
- Empty, loading, error and confirmation states.

UI components should not directly implement low-level filesystem or database operations.

### 4.2 Feature layer

Feature modules should contain workflows and domain-level behavior:

- Simple Notes.
- Advanced Notes.
- Code Editor.
- Search.
- File management.
- Settings and preferences.

Keep feature boundaries clear so each mode can evolve without tightly coupling the entire application.

### 4.3 Service layer

Services should provide well-defined interfaces for:

- Note persistence.
- Local file operations.
- Search.
- Import and export.
- Backup and recovery.
- Preferences.

The UI should call services rather than duplicate storage logic across components.

### 4.4 Native layer

Rust/Tauri commands should handle privileged native operations where needed, such as filesystem access and database integration. Expose only the operations required by the application.

Tauri capabilities and permissions should remain as narrow as practical. Validate inputs and return understandable errors.

## 5. Planned feature architecture

### Simple Notes

Planned responsibilities:

- Create, edit, rename and delete notes.
- Plain-text content and title.
- Folders, pinning, favorites and recent items.
- Autosave and manual save.
- Search, trash and restore.

### Advanced Notes

TipTap is the proposed rich-text editor. Planned capabilities include headings, paragraphs, emphasis, lists, checklists, links, tables, Markdown support, undo/redo and export.

### Code Editor

CodeMirror 6 is the proposed editing engine. Planned capabilities include syntax highlighting, line numbers, multiple tabs, find/replace, indentation settings, word wrap and language support added incrementally.

The initial release should not execute arbitrary user code.

## 6. Data and storage architecture

The confirmed direction is **SQLite plus ordinary local files**. Integration has not started.

### SQLite — planned use

Store application-managed information such as:

- Notes and note metadata.
- Titles and folder hierarchy.
- Pinned/favorite state.
- Recent-document metadata.
- Workspace metadata.
- Preferences.
- Recovery and backup metadata.

### Ordinary local files — planned use

Store user-managed documents and code files, for example `.txt`, `.md`, `.html`, `.css`, `.js`, `.ts`, `.tsx`, `.json`, `.py` and `.rs`.

### Data ownership rules

1. Every document must have a clearly defined owner: database-managed or file-managed.
2. Avoid two independently editable copies of the same document.
3. An exported note is a separate copy unless linked-file behavior is explicitly designed.
4. Use database transactions for database changes.
5. Use safe/atomic file-write patterns where appropriate.
6. Define backup, restore and migration behavior before release.

## 7. Security and privacy

- Basic editing should work offline.
- No account or cloud service should be required for core use.
- Do not add analytics or personal-data collection without an explicit product decision.
- Keep Tauri permissions narrow.
- Treat imported files as untrusted input.
- Do not execute arbitrary code in the initial release.
- Do not promise crash recovery until it has been implemented and tested.
- Avoid logging document contents or sensitive local paths unnecessarily.

## 8. Proposed target source structure

Create directories when their features are implemented; do not add empty folders just to match this proposal.

```text
src/
├── app/
├── components/
│   ├── layout/
│   ├── navigation/
│   ├── documents/
│   └── dialogs/
├── features/
│   ├── simple-notes/
│   ├── advanced-notes/
│   ├── code-editor/
│   ├── search/
│   └── settings/
├── editor/
├── services/
├── stores/
├── styles/
├── types/
├── App.tsx
├── App.css
└── main.tsx

src-tauri/
├── capabilities/
├── src/
├── migrations/   # if/when database migrations are introduced
└── tauri.conf.json

docs/
├── DEVELOPMENT_PLAN.md
├── ARCHITECTURE.md
└── CHANGELOG.md
```

## 9. Quality and testing strategy

Planned checks should grow with the implementation:

- TypeScript type-check and production frontend build.
- Unit tests for domain logic and transformations.
- Database migration and transaction tests.
- File open/save and content-preservation tests.
- Recovery and backup/restore tests.
- Tauri permission and error-path tests.
- Manual desktop tests at different window sizes.
- macOS packaging and installation tests.

A successful compile alone does not prove that user data is safely saved.

## 10. Naming and identifiers

The GitHub repository is `15-Nexonith-Editor`. Current project metadata still uses `universal-editor`:

- npm package: `universal-editor`
- Tauri product name: `universal-editor`
- Tauri identifier: `com.wadiya.universal-editor`
- Rust package: `universal-editor`
- Window title: `universal-editor`

These identifiers are recorded as observed. Decide the final product naming and identifier policy before changing them, since application identifiers can affect installed app identity and user-data locations.

## 11. Architecture change process

When changing this architecture:

1. Inspect the current code and configuration.
2. Check `git status` and preserve unrelated work.
3. Explain the reason for the change.
4. Update this document and the development plan.
5. Implement one logical change at a time.
6. Run relevant tests/builds.
7. Record completed changes in `CHANGELOG.md`.
