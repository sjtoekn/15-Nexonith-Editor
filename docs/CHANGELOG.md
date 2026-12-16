# Changelog

All notable project changes should be recorded in this file.

The project is in early development. This changelog records verified repository and scaffold milestones; it does not imply that planned editor features are complete.

## [Unreleased]

### Added
- Open folder… in the Code section: a folder tree that opens files in tabs. Hidden files, `node_modules`, `target` and `dist` are not listed. The folder is remembered. Binary files and files over 20 MB are refused. Adds `fs:allow-read-dir` and `fs:allow-stat`.
- Import Markdown, HTML and plain text files as notes (Import… button). Embedded pictures are kept; linked pictures are not loaded.
- File conflicts: ⌘S no longer overwrites a file changed elsewhere without asking (Overwrite, Reload from disk or Cancel). Adds migration 007 (`disk_hash`).
- Access to picked files is kept after a restart (persisted-scope plugin, `fs:allow-exists`).
- Files on disk (code files): Open file… (⌘O in the Code section, several files at once), ⌘S also writes a linked file, Save as… (⇧⌘S) links a code file to a new file, and Show in Finder. The status bar says whether the editor copy is saved to the file. Language is picked from the file extension. Adds migration 006 (`file_path`) and the `dialog:allow-open` and `fs:allow-read-text-file` permissions. Opening a whole folder is not done yet.
- Unsaved-change protection: closing the window first finishes writing pending changes, and if they still cannot be saved a "Quit anyway / Stay" warning appears (adds `core:window:allow-destroy` and `dialog:allow-ask`). ⌘S and closing now wait until the save has really finished.
- Large notes and code files: the note list shows only the first 200 characters of each note, search skips work when the box is empty, and the word/line/character count updates without blocking typing.
- Code editor: find and replace (⌘F inside a code file, ⌘G / ⇧⌘G next and previous match, ⌥G go to line), a Wrap toggle for long lines, and an indentation choice (2 spaces, 4 spaces or tabs). Wrap and indentation are remembered and apply to every code file. Adds the `@codemirror/search` package.
- Code files: a new Code section with a CodeMirror 6 editor, line numbers, syntax highlighting (JavaScript, TypeScript, HTML, CSS, JSON, Python, Rust, SQL, Markdown) in light and dark themes, a language picker, Tab indent and bracket matching. Code files use the same tabs, pin, favorite, Trash and autosave as notes; All Notes and Folders list notes only. Adds migration 005 (`kind`, `language`) and the `@codemirror/*` packages.
- Export a note as Markdown, HTML or plain text from the Export button (save dialog; images are embedded). Adds the Tauri dialog and fs plugins, limited to `dialog:allow-save` and `fs:allow-write-text-file` for the chosen file.
- Markdown support: pasting Markdown text converts it to rich text, and notes can be exported as Markdown.
- Undo and Redo buttons in the formatting bar (⌘Z and ⇧⌘Z still work).
- User guide, updated README and the GPL-3.0 license.
- macOS packaging: own app icon, app and DMG targets, ad-hoc signing.
- Tests (`npm test`): backup rules, save queue against SQLite, migrations, links, CSP and permissions, color contrast, line endings and speed.
- Fixed: editing a code file with Windows (CRLF) line endings keeps them.
- Fixed: a folder change that is still being written now counts as unsaved when quitting.
- Fixed: the light theme's code comment color is readable, and the folder switcher no longer claims to be tabs.
- Settings: text size, line spacing and note font, code indentation and word wrap, and a starting folder for "Save as". Shortcuts ⌘, and ⌘= ⌘− ⌘0, with a full shortcut list.
- Backups: one automatic backup a day (last 7 kept), "Back up now" to any file, and restore from Settings. Restore never overwrites or deletes a note.
- A linked code file shows after a restart that it has changes not saved to the file.
- The "Reload" button on the error screen writes pending changes first.
- The note list shows a 🖼 Image marker for notes that contain pictures.
- Images in notes: add with the Image button or by pasting. PNG, JPEG, WebP and GIF; large pictures are shrunk to 1600 px. Images are stored in SQLite (migration 004).
- Links open in the default browser or mail app with ⌘+click, or with the Open button in the link bar (adds the Tauri opener plugin).
- Tables in notes: insert a 3x3 table, add or delete rows and columns, toggle the header row, delete the table.
- Checklists (clickable checkboxes, nested) and links in notes. Links are edited with the Link button and are not opened on click yet; only http, https and mailto addresses are accepted.
- Rich-text note editor (TipTap) with a formatting toolbar: bold, italic, strike, code, headings, lists, quote and code block. Existing plain-text notes open unchanged and are converted only when edited.
- Folders: create, rename, delete, and move notes between folders (migration 002). Deleting a folder keeps its notes.
- Trash with restore, delete forever and Empty Trash; deleting a note now moves it to Trash.
- Pin and Favorite for notes (stored in SQLite), with Pinned and Favorites sections.
- ⌘S manual save (also retries after a failed save).
- SQLite storage for notes with autosave.
- Theme setting (System, Light, Dark) and ⌘N, ⌘W, ⌘F shortcuts.
- Note tabs, toolbar (word wrap, delete) and status bar.
- Note list with search and new note; plain-text editing held in memory only.
- App shell with a resizable, collapsible sidebar (⌘B) and empty states.
- React error boundary and `docs/CONVENTIONS.md`.

### Fixed
- The status bar shows "1 line" instead of "1 lines" for code files.
- Browser autofill no longer pops up on the title, search, folder name and link inputs.
- The link bar now closes when focus moves to the editor or title.

### Security
- Set a restrictive Content Security Policy and removed the unused opener plugin.

### Changed
- Removed the "Word wrap" toggle from notes: rich text always wraps. It returns with the code editor.
- ⌘B is bold inside a note; it still toggles the sidebar elsewhere.
- Moved the app component and styles into `src/app/` and `src/styles/`.
- Renamed remaining Universal Editor references to Nexonith Editor.
- Replaced the starter screen, title and favicon.

### Removed
- Starter logos and the sample `greet` command.

### Planned
- Build the Nexonith Editor application shell.
- Build the Simple Notes workflow.
- Add Advanced Notes / rich-text editing.
- Add Code Editor functionality.
- Integrate local persistence using SQLite and ordinary files.
- Add autosave, recovery, backup and restore.
- Prepare macOS packaging.

## [0.1.0] — 2026-12-16

### Added
- Initial Tauri 2 + React + TypeScript + Vite project scaffold.
- Rust application scaffold.
- npm dependency lockfile.
- Tauri configuration, default capability configuration and application icons.
- Initial development plan at `docs/DEVELOPMENT_PLAN.md`.
- Git repository initialized on the `main` branch.
- Initial commit: `744d08e` — `Initial commit: Nexonith Editor project setup`.
- GitHub remote configured and initial `main` branch pushed to `https://github.com/sjtoekn/15-Nexonith-Editor.git`.

### Verified
- Default Tauri + React starter application launched successfully in development.
- Initial source and configuration files inspected.
- `.gitignore` updated to exclude environment secrets, Rust build output and local database files.

### Not implemented in this version
- Simple Notes.
- Advanced Notes / rich-text editing.
- CodeMirror integration.
- TipTap integration.
- SQLite integration.
- Application-level note/file persistence.
- Autosave and recovery.
- macOS DMG release.

---

## Changelog rules

- Use `Added`, `Changed`, `Fixed`, `Removed`, `Security`, `Verified`, `Planned` or `Not implemented` headings as appropriate.
- Record user-visible or developer-relevant changes.
- Only mark a feature as implemented after the code exists and the behavior has been tested.
- Keep planned work under `Unreleased`.
- Add dates and commit identifiers when they are known.
