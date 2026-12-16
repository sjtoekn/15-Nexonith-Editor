# Code conventions

## Folders
- `src/app/` — application root and app-wide components.
- `src/styles/` — global styles.
- `src/components/` — shared UI components.
- `src/features/<feature-name>/` — one folder per feature.
- `src/services/` — storage and Tauri calls.

Create a folder only when its first file is added.

## Naming
- React components: `PascalCase.tsx`.
- Other TypeScript files: `camelCase.ts`.
- Feature folders: `kebab-case`.
- Rust: standard `snake_case`.

## Rules
- UI components do not call Tauri `invoke` directly; use a service.
- Handle async errors and show the user a clear message. The React error boundary only catches rendering errors.
- Add Tauri permissions only when a feature needs them.
- Run `npm run build` before committing.
