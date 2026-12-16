# Contributing to Nexonith Editor

Thank you for helping.

## Before you start

For anything larger than a small fix, open an issue first and describe the change.

## Setup

You need a Mac with Apple Silicon, Node.js 24, Rust (stable) and Xcode's command
line tools.

```bash
git clone https://github.com/<your-username>/15-Nexonith-Editor.git
cd 15-Nexonith-Editor
npm install
npm run tauri dev
```

The development app uses the same database as an installed copy. Back up your
notes (Settings) before testing anything that changes or deletes data.

## Making a change

1. Create a branch: `git switch -c short-description`.
2. Follow [the code conventions](docs/CONVENTIONS.md). Keep the change small and focused.
3. Add or update tests in `tests/` when behavior changes.
4. Run the checks:

```bash
npm test
npm run build
```

5. Try the change in the app.
6. Commit, push to your fork and open a Pull Request. Say what changed, why, and
   how you tested it. Add a screenshot for visible changes.

## Rules

- Never edit a database migration that has already shipped. Add a new numbered one.
- No analytics, data collection or required online services.
- Do not execute code from notes or files.
- Add Tauri permissions only when a feature needs them, and keep them narrow.
- Never commit secrets, personal data or signing keys.

## Reporting problems

Open an issue with your macOS version, the steps to reproduce, and what you
expected. Do not attach your notes database or a backup: they hold your notes.
For a security problem, do not post the details in a public issue; ask the
maintainer for a private way to send them.

## License

By contributing you agree that your contribution is licensed under
[GPL-3.0](LICENSE), and you confirm that you have the right to submit it.
