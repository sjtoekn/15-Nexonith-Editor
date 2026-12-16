# Data storage

Notes are stored in SQLite, in `nexonith.db` inside
`~/Library/Application Support/com.wadiya.nexonith-editor/`.

The schema is in `src-tauri/migrations/`. Never edit a migration that has
already run; add a new numbered file and register it in `src-tauri/src/lib.rs`.

Changes are saved as you type, one write at a time. Delete is permanent until
Trash is implemented.
