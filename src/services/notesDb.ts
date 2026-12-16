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

export async function loadNotes() {
  return (await db()).select<Note[]>(
    `SELECT id, title, body, updated_at AS updatedAt
     FROM notes WHERE deleted_at IS NULL ORDER BY created_at DESC`,
  );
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
    `INSERT INTO notes (id, title, body, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $4)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, body = excluded.body, updated_at = excluded.updated_at`,
    [id, note.title, note.body, note.updatedAt],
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
