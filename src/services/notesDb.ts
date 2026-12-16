import Database from "@tauri-apps/plugin-sql";
import type { Folder, Note } from "../features/notes/types";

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
  folderId: string | null;
  html: string | null;
  kind: "note" | "code";
  language: string;
  filePath: string | null;
  diskHash: string | null;
};

// Loads every note, including those in the Trash.
export async function loadNotes(): Promise<Note[]> {
  const rows = await (
    await db()
  ).select<Row[]>(
    `SELECT id, title, body, updated_at AS updatedAt, pinned, favorite, deleted_at AS deletedAt,
            folder_id AS folderId, content AS html, kind, language, file_path AS filePath,
            disk_hash AS diskHash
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

// Callers of saveNow() wait here until the queue has been written (or has failed).
let waiters: (() => void)[] = [];

// Manual save (⌘S) and the check before closing: writes anything still waiting,
// retries after an error, and resolves when nothing more is being written.
export function saveNow() {
  const notes = new Promise<void>((resolve) => {
    waiters.push(resolve);
    void flush();
  });
  return Promise.all([notes, folderQueue]).then(() => {});
}

// True while changes are waiting to be written, or could not be written.
export function hasUnsavedChanges() {
  return running || pending.size > 0 || folderJobs > 0;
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
    `INSERT INTO notes (id, title, body, pinned, favorite, created_at, updated_at, deleted_at, folder_id, content, kind, language, file_path, disk_hash)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8, $9, $10, $11, $12, $13)
     ON CONFLICT(id) DO UPDATE SET
       title = excluded.title, body = excluded.body,
       pinned = excluded.pinned, favorite = excluded.favorite,
       updated_at = excluded.updated_at, deleted_at = excluded.deleted_at,
       folder_id = excluded.folder_id, content = excluded.content,
       kind = excluded.kind, language = excluded.language,
       file_path = excluded.file_path, disk_hash = excluded.disk_hash`,
    [
      id,
      note.title,
      note.body,
      note.pinned ? 1 : 0,
      note.favorite ? 1 : 0,
      note.updatedAt,
      note.deletedAt,
      note.folderId,
      note.html,
      note.kind,
      note.language,
      note.filePath,
      note.diskHash,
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
    const done = waiters;
    waiters = [];
    for (const resolve of done) resolve();
  }
}

// Images are written before a note refers to them, so a saved note never
// points at a missing picture.
const imageCache = new Map<string, Promise<string | null>>();

export async function saveImage(dataUrl: string) {
  const id = crypto.randomUUID();
  await (
    await db()
  ).execute("INSERT INTO images (id, data, created_at) VALUES ($1, $2, $3)", [
    id,
    dataUrl,
    Date.now(),
  ]);
  imageCache.set(id, Promise.resolve(dataUrl));
  return id;
}

export function loadImage(id: string) {
  let found = imageCache.get(id);
  if (!found) {
    found = db()
      .then((database) =>
        database.select<{ data: string }[]>(
          "SELECT data FROM images WHERE id = $1",
          [id],
        ),
      )
      .then((rows) => rows[0]?.data ?? null);
    // Do not cache failures, so a later attempt can succeed.
    found.catch(() => imageCache.delete(id));
    imageCache.set(id, found);
  }
  return found;
}

export async function loadFolders() {
  return (await db()).select<Folder[]>(
    "SELECT id, name FROM folders ORDER BY created_at, id",
  );
}

// Folder changes are rare, so they run one after another in their own queue.
let folderQueue: Promise<void> = Promise.resolve();
let folderJobs = 0;

function queueFolderJob(job: (database: Database) => Promise<unknown>) {
  folderJobs++;
  folderQueue = folderQueue.then(async () => {
    listener("saving");
    try {
      await job(await db());
      listener("saved");
    } catch (error) {
      console.error("Could not save folders:", error);
      listener("error");
    } finally {
      folderJobs--;
    }
  });
}

export function queueFolderSave(folder: Folder) {
  queueFolderJob((database) =>
    database.execute(
      `INSERT INTO folders (id, name, created_at) VALUES ($1, $2, $3)
       ON CONFLICT(id) DO UPDATE SET name = excluded.name`,
      [folder.id, folder.name, Date.now()],
    ),
  );
}

// Deleting a folder keeps its notes: they simply lose their folder.
export function queueFolderDelete(id: string) {
  queueFolderJob(async (database) => {
    await database.execute(
      "UPDATE notes SET folder_id = NULL WHERE folder_id = $1",
      [id],
    );
    await database.execute("DELETE FROM folders WHERE id = $1", [id]);
  });
}

// Everything that goes into a backup.
export async function loadBackupData() {
  const database = await db();
  const images = await database.select<{ id: string; data: string; createdAt: number }[]>(
    "SELECT id, data, created_at AS createdAt FROM images",
  );
  return { notes: await loadNotes(), folders: await loadFolders(), images };
}

// Adds restored items. Pictures and folders go first, so that a note never
// points at something missing if this stops half way. Running it again is safe.
export async function addRestored(added: {
  notes: Note[];
  folders: Folder[];
  images: { id: string; data: string; createdAt: number }[];
}) {
  const database = await db();
  for (const image of added.images) {
    await database.execute(
      "INSERT OR IGNORE INTO images (id, data, created_at) VALUES ($1, $2, $3)",
      [image.id, image.data, image.createdAt],
    );
    imageCache.delete(image.id);
  }
  for (const folder of added.folders) {
    await database.execute(
      "INSERT OR IGNORE INTO folders (id, name, created_at) VALUES ($1, $2, $3)",
      [folder.id, folder.name, Date.now()],
    );
  }
  for (const note of added.notes) await write(note.id, note);
}
