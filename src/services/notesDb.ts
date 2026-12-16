import Database from "@tauri-apps/plugin-sql";
import type { Note } from "../features/notes/types";

export type SaveState = "saved" | "saving" | "error";

let connection: Promise<Database> | null = null;

function db() {
  connection ??= Database.load("sqlite:nexonith.db").catch((error) => {
    connection = null;
    throw error;
  });
  return connection;
}

type Row = {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
  pinned: number;
  favorite: number;
  deletedAt: number | null;
};

// Loads every note, including those in the Trash.
export async function loadNotes(): Promise<Note[]> {
  const rows = await (await db()).select<Row[]>(
    `SELECT id, title, body, updated_at AS updatedAt, pinned, favorite, deleted_at AS deletedAt
     FROM notes ORDER BY created_at DESC`,
  );
  return rows.map((row) => ({
    ...row,
    pinned: row.pinned !== 0,
    favorite: row.favorite !== 0,
  }));
}

// Latest pending change per note; null means delete.
const pending = new Map<string, Note | null>();
let running = false;
let listener: (state: SaveState) => void = () => {};

export function onSaveState(next: (state: SaveState) => void) {
  listener = next;
}

export function queueSave(note: Note) {
  pending.set(note.id, note);
  void flush();
}

// Manual save (⌘S): writes anything still waiting, and retries after an error.
export function saveNow() {
  return flush();
}

// Permanently removes a note. Normal deletes only set deletedAt (Trash).
export function queueDelete(id: string) {
  pending.set(id, null);
  void flush();
}

async function write(id: string, note: Note | null) {
  const database = await db();
  if (!note) {
    await database.execute("DELETE FROM notes WHERE id = $1", [id]);
    return;
  }
  await database.execute(
    `INSERT INTO notes (id, title, body, pinned, favorite, created_at, updated_at, deleted_at)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, body = excluded.body,
       pinned = excluded.pinned, favorite = excluded.favorite,
       updated_at = excluded.updated_at, deleted_at = excluded.deleted_at`,
    [
      id,
      note.title,
      note.body,
      note.pinned ? 1 : 0,
      note.favorite ? 1 : 0,
      note.updatedAt,
      note.deletedAt,
    ],
  );
}

// Writes one change at a time, so an older version can never overwrite a newer one.
async function flush() {
  if (running) return;
  running = true;
  listener("saving");
  try {
    while (pending.size) {
      const [id, note] = [...pending][0];
      await write(id, note);
      if (pending.get(id) === note) pending.delete(id);
    }
    listener("saved");
  } catch (error) {
    console.error("Could not save notes:", error);
    listener("error");
  } finally {
    running = false;
  }
}
