# Universal Editor --- Development Plan

**Status:** Initial Tauri desktop launch successful; product features
are not yet implemented.\
**Plan date:** 16 December 2026\
**Initial platform:** macOS on Apple Silicon (Mac mini M1)\
**Future platforms:** Windows and Linux\
**Project path:** `~/Downloads/Universal-Editor`\
**Application identifier:** `com.wadiya.universal-editor`

## 1. Product vision

Universal Editor is a free, local-first desktop workspace combining: 1.
**Simple Notes** --- quick plain-text notes. 2. **Advanced Notes** ---
formatted notes with rich text and Markdown support. 3. **Code Editor**
--- editing programming and structured-text files.

The first release is for personal use on the user's Mac. The
architecture should support future Windows/Linux releases and reuse of
suitable editor components in a future free-tools website.

## 2. Confirmed decisions

  Area                  Decision
  --------------------- ---------------------------------------------
  Product name          Universal Editor (working name)
  Desktop framework     Tauri 2
  Frontend              React + TypeScript
  Bundler               Vite
  Backend               Rust
  Package manager       npm
  Editor modes          Simple Notes + Advanced Notes + Code Editor
  Storage               SQLite + ordinary local files
  First platform        macOS / Apple Silicon
  Distribution target   macOS DMG
  Pricing direction     Free
  Future platforms      Windows and Linux

## 3. Current verified project state

The user reported this environment:

-   Architecture: `arm64`
-   macOS: `26.6.2`
-   Node.js: `v24.19.0`
-   npm: `11.17.0`
-   Rust: `1.99.1`
-   Cargo: `1.99.1`
-   Xcode developer directory:
    `/Applications/Xcode.app/Contents/Developer`
-   Git: `2.50.1`

The Tauri project generator was run with: - Project:
`Universal-Editor` - Package: `universal-editor` - Identifier:
`com.wadiya.universal-editor` - Frontend: TypeScript / JavaScript -
Package manager: npm - Template: React - Flavor: TypeScript

The initial Tauri + React welcome screen was successfully launched. This
confirms the starter app runs; it does **not** mean the planned editor
features exist yet.

Observed source files:

``` text
src/
  App.css
  App.tsx
  assets/react.svg
  main.tsx
  vite-env.d.ts

src-tauri/
  capabilities/default.json
  src/lib.rs
  src/main.rs
  tauri.conf.json
  Cargo.toml
  build.rs
```

The initial `package.json` included React, React DOM, Tauri API, Tauri
opener plugin, TypeScript, Vite, React Vite plugin, and Tauri CLI.
CodeMirror, TipTap, and SQLite integration have **not** been verified as
installed.

## 4. Functional requirements

### 4.1 Main interface

-   Sidebar navigation.
-   Folder and document browser.
-   Main editor workspace.
-   Toolbar and document tabs.
-   Search.
-   Visible save status.
-   Light and dark themes.
-   Resizable desktop layout.
-   Clean, calm, accessible visual design.

Suggested navigation: All Notes, Recent, Favorites, Pinned, Folders,
Trash, Projects/Workspaces, Settings.

### 4.2 Simple Notes

-   Create, edit, rename, and delete notes.
-   Editable title and plain-text content.
-   Autosave and manual Save.
-   Save As / export.
-   Search titles and contents.
-   Folders, pinning, favorites, recent notes.
-   Trash and restore.
-   Clear error and empty states.

### 4.3 Advanced Notes

-   Rich-text editing.
-   Headings, paragraphs, bold, italic, underline.
-   Bulleted and numbered lists.
-   Checklists, links, tables.
-   Markdown editing and preview/conversion.
-   Images with a defined local-storage strategy.
-   Undo and redo.
-   Export to supported formats.

### 4.4 Code Editor

-   CodeMirror 6 is the proposed editor engine.
-   Syntax highlighting and line numbers.
-   Multiple tabs.
-   Find and replace.
-   Indentation, tab-size settings, word wrap.
-   Bracket matching and language-aware editing.
-   Add language support incrementally: JavaScript, TypeScript, HTML,
    CSS, JSON, Python, Markdown, Rust.
-   Open and save normal local files.
-   Preserve file extensions and content.
-   Warn about unsaved changes.
-   Do not execute arbitrary user code in the initial release.

### 4.5 File management

-   Open, Save, Save As.
-   Create, rename, move files and folders.
-   Import and export.
-   Recent files and project workspaces.
-   Handle unsupported/binary files safely.
-   Warn before overwriting externally changed files where practical.

### 4.6 Saving and recovery

-   Autosave with visible status.
-   Manual Save and keyboard shortcut.
-   Unsaved-change tracking.
-   Draft recovery after unexpected shutdown.
-   Local backup and restore.
-   Clear save-failure messages.
-   Atomic file-write patterns where appropriate.
-   Test database and file recovery separately.

### 4.7 Settings and accessibility

-   Light/dark/system theme.
-   Font family and size.
-   Line spacing, tab size, indentation, word wrap.
-   Autosave settings and default save location.
-   Keyboard shortcuts.
-   Keyboard navigation and accessible labels.

## 5. Storage architecture

The confirmed choice is **SQLite + ordinary local files**.

### SQLite should hold

-   App-managed notes and their metadata.
-   Titles and folder hierarchy.
-   Pinned/favorite state.
-   Recent-document metadata.
-   Workspace metadata.
-   Preferences.
-   Recovery and backup metadata.

### Normal files should hold

User-managed documents and code, such as `.txt`, `.md`, `.html`, `.css`,
`.js`, `.ts`, `.tsx`, `.json`, `.py`, and `.rs`.

### Data-integrity rules

-   Clearly define whether each document is database-owned or
    file-owned.
-   Do not maintain two unsynchronized editable copies of the same
    document.
-   Treat an exported note as a separate copy unless linked-file
    behavior is deliberately implemented.
-   Use database transactions and safe file writes.
-   Explain storage locations and provide backup/export options.

## 6. Proposed technology choices

  -----------------------------------------------------------------------
  Area                    Technology              Status
  ----------------------- ----------------------- -----------------------
  Desktop                 Tauri 2                 Selected; scaffold
                                                  exists

  UI                      React + TypeScript      Selected; scaffold
                                                  exists

  Build                   Vite                    Selected; scaffold
                                                  exists

  Native layer            Rust                    Selected; scaffold
                                                  exists

  Plain/code editing      CodeMirror 6            Proposed, not verified
                                                  installed

  Rich text               TipTap                  Proposed, not verified
                                                  installed

  Database                SQLite                  Proposed, not
                                                  integrated yet

  Styling                 CSS / documented design To implement
                          system                  

  Tests                   Type checks, unit,      To implement
                          integration, manual     
                          desktop tests           

  Packaging               Tauri macOS bundling /  Planned
                          DMG                     
  -----------------------------------------------------------------------

Check compatibility with the current dependency versions before adding
packages.

## 7. Development roadmap

### Phase 1 --- Foundation

-   [x] Check development environment.
-   [x] Generate Tauri 2 + React + TypeScript project.
-   [x] Select npm.
-   [x] Set application identifier.
-   [x] Launch default desktop application successfully.
-   [ ] Verify Git repository and `.gitignore`.
-   [ ] Review Tauri configuration and permissions.
-   [ ] Establish code conventions and project documentation.
-   [ ] Add app shell and error handling.

### Phase 2 --- Professional UI

-   [ ] Application shell and sidebar.
-   [ ] Document browser and folder navigation.
-   [ ] Editor workspace, tabs, and toolbar.
-   [ ] Search and empty states.
-   [ ] Light/dark themes.
-   [ ] Resizing and keyboard navigation checks.

### Phase 3 --- Simple Notes

-   [ ] Create/edit/rename/delete notes.
-   [ ] Titles and folders.
-   [ ] Pin/favorite/recent.
-   [ ] Autosave and manual Save.
-   [ ] Search.
-   [ ] Trash and restore.

### Phase 4 --- Advanced Notes

-   [ ] Integrate rich-text editor.
-   [ ] Formatting toolbar.
-   [ ] Lists, checklists, links, tables.
-   [ ] Markdown support.
-   [ ] Undo/redo.
-   [ ] Export and persistence tests.

### Phase 5 --- Code Editor

-   [ ] Integrate CodeMirror 6.
-   [ ] Syntax highlighting and line numbers.
-   [ ] Multiple tabs.
-   [ ] Find/replace.
-   [ ] Indentation and word wrap settings.
-   [ ] Unsaved-change warnings.
-   [ ] Large-file and content-preservation tests.

### Phase 6 --- Database and files

-   [ ] Integrate SQLite.
-   [ ] Document schema and migrations.
-   [ ] Local file open/save and Save As.
-   [ ] File/folder operations.
-   [ ] Import/export.
-   [ ] Permission and conflict handling.

### Phase 7 --- Reliability and usability

-   [ ] Draft/crash recovery.
-   [ ] Backup and restore.
-   [ ] Preferences and shortcuts.
-   [ ] Accessibility.
-   [ ] Performance testing.
-   [ ] Privacy/security review.
-   [ ] Data-integrity tests.

### Phase 8 --- Release and future platforms

-   [ ] Test on Apple Silicon Mac.
-   [ ] Build macOS application bundle and DMG.
-   [ ] Test DMG installation and launch.
-   [ ] Test upgrade and user-data preservation.
-   [ ] Write user documentation and known limitations.
-   [ ] Plan Windows and Linux builds.
-   [ ] Assess reusable components for future free-tools website.

## 8. Suggested target folder structure

This is a future structure, not a claim that these folders already
exist:

``` text
Universal-Editor/
├── docs/
│   ├── DEVELOPMENT_PLAN.md
│   ├── ARCHITECTURE.md
│   ├── DATA_STORAGE.md
│   └── CHANGELOG.md
├── public/
├── src/
│   ├── app/
│   ├── components/
│   │   ├── layout/
│   │   ├── navigation/
│   │   ├── documents/
│   │   └── dialogs/
│   ├── features/
│   │   ├── simple-notes/
│   │   ├── advanced-notes/
│   │   ├── code-editor/
│   │   ├── search/
│   │   └── settings/
│   ├── editor/
│   ├── services/
│   ├── stores/
│   ├── styles/
│   ├── types/
│   ├── App.tsx
│   ├── App.css
│   └── main.tsx
├── src-tauri/
├── package.json
├── package-lock.json
└── tsconfig.json
```

Create directories when their features are implemented; do not create
empty complexity prematurely.

## 9. Acceptance criteria

A release is not complete merely because it compiles. Verify that: - App
launches on the target Mac. - A titled note can be created, saved,
closed, and reopened without data loss. - Autosave and manual Save show
clear status. - Save As creates the expected file. - Notes can be
searched and organized. - Rich-text formatting persists after
reopening. - Code files open/save without unintended content changes. -
Unsaved changes are not silently discarded. - Backup and restore work. -
File permission errors are understandable. - Layout works at different
window sizes. - DMG mounts, installs, and launches successfully.

## 10. Security and privacy boundaries

-   Core editing should work offline.
-   No account or cloud service should be required for basic use.
-   Do not add analytics or personal-data collection without a separate
    explicit product decision.
-   Keep Tauri capabilities and file permissions as narrow as practical.
-   Treat imported files as untrusted.
-   Do not execute arbitrary code in the initial release.
-   Do not claim recovery is guaranteed until tested.

## 11. Development commands

Run from the project root:

``` bash
cd ~/Downloads/Universal-Editor

# Install dependencies
npm install

# Run desktop app in development
npm run tauri dev

# Type-check and build frontend
npm run build

# Build Tauri release bundle
npm run tauri build
```

Verify actual output paths from the build output and Tauri
configuration; do not assume the DMG path before building.

## 12. ZIP backup commands

### Full project ZIP

This includes generated folders such as dependencies/build output if
present. Use for a complete local snapshot, but review its size and
contents.

``` bash
cd ~/Downloads
PROJECT="Universal-Editor"
STAMP=$(date +%Y%m%d-%H%M%S)
ARCHIVE="${PROJECT}-full-${STAMP}.zip"

ditto -c -k --sequesterRsrc --keepParent --norsrc \
  "$PROJECT" "$ARCHIVE"

echo "Created: $HOME/Downloads/$ARCHIVE"
```

### Recommended clean handover ZIP

First ensure `.gitignore` contains at least:

``` gitignore
node_modules/
dist/
src-tauri/target/
.DS_Store
*.log
.env
.env.*
!.env.example
```

Then create a clean archive excluding generated dependencies/build
products:

``` bash
cd ~/Downloads
PROJECT="Universal-Editor"
STAMP=$(date +%Y%m%d-%H%M%S)
ARCHIVE="${PROJECT}-handover-${STAMP}.zip"

ditto -c -k --sequesterRsrc --keepParent --norsrc \
  --exclude "$PROJECT/node_modules" \
  --exclude "$PROJECT/dist" \
  --exclude "$PROJECT/src-tauri/target" \
  "$PROJECT" "$ARCHIVE"

echo "Created: $HOME/Downloads/$ARCHIVE"
```

Inspect before sharing:

``` bash
unzip -l ~/Downloads/Universal-Editor-handover-*.zip
```

Never include secrets, API keys, private certificates, signing
identities, or personal data in a shared ZIP. Include
`package-lock.json` and the `docs/` folder for developer handover.

## 13. Git and change management

Check status:

``` bash
cd ~/Downloads/Universal-Editor
git status
```

If it is not already a Git repository:

``` bash
git init
```

After reviewing `.gitignore`:

``` bash
git add .
git commit -m "Initial Universal Editor project foundation"
```

Make small commits after verified milestones. Do not commit
dependencies, generated build folders, secrets, or private signing
material.

## 14. Handover rules

1.  Read this plan before changing the project.
2.  Inspect current source files and `package.json`; this plan describes
    intended scope, not necessarily current implementation.
3.  Check `git status` before editing.
4.  Keep Universal Editor separate from the user's other projects.
5.  Inspect existing code before replacing it.
6.  Make one logical change at a time.
7.  Run relevant checks after each change.
8.  Update this plan and `CHANGELOG.md` when decisions or implementation
    status change.
9.  Mark a feature complete only after implementation and testing.
10. Preserve user data; avoid destructive migrations.

## 15. Immediate next session

1.  Inspect `src/App.tsx`, `src/App.css`, and `src/main.tsx`.
2.  Inspect `src-tauri/tauri.conf.json`, `Cargo.toml`, and capabilities.
3.  Check Git status and `.gitignore`.
4.  Establish the first UI component structure.
5.  Implement the application shell and navigation.
6.  Run and verify the UI before integrating editor engines or
    persistence.

------------------------------------------------------------------------

**Document status:** Initial development plan based on user decisions
and terminal output recorded on 16 December 2026.\
**Important:** Planned features are not represented as completed
features unless explicitly checked above.
