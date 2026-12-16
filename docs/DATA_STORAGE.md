# Data storage

Notes are stored in SQLite, in `nexonith.db` inside
`~/Library/Application Support/com.wadiya.nexonith-editor/`.

The schema is in `src-tauri/migrations/`. Never edit a migration that has
already run; add a new numbered file and register it in `src-tauri/src/lib.rs`.

Changes are saved as you type, one write at a time. Deleting a note moves it to
Trash (`deleted_at` is set); "Delete forever" removes the row.

Folders live in the `folders` table (migration 002). A note's `folder_id` is
not a foreign key: deleting a folder first clears `folder_id` on its notes, so
they move to "No folder" rather than being deleted.

Rich text (migration 003): `notes.content` holds the note as HTML and is NULL
for notes that were only ever plain text. `notes.body` always holds the plain
text, so search, previews and word counts do not need to read HTML. When HTML
is loaded, TipTap drops anything outside its schema (scripts, unknown tags).
