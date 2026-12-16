// The backup file format and the restore rules. No Tauri calls here, so it can be tested alone.
import type { Folder, Note } from "../features/notes/types";

export type Picture = { id: string; data: string; createdAt: number };
export type Backup = { notes: Note[]; folders: Folder[]; images: Picture[] };

const APP = "nexonith-editor";
const VERSION = 1;

export function serializeBackup(backup: Backup) {
  // Pictures that no note refers to are left out.
  const used = new Set(
    backup.notes.flatMap((n) =>
      [...(n.html ?? "").matchAll(/data-image-id="([^"]+)"/g)].map((m) => m[1]),
    ),
  );
  return JSON.stringify({
    app: APP,
    version: VERSION,
    createdAt: Date.now(),
    notes: backup.notes,
    folders: backup.folders,
    images: backup.images.filter((i) => used.has(i.id)),
  });
}

type Loose = Record<string, unknown>;
const isObject = (v: unknown): v is Loose => typeof v === "object" && v !== null;
const isText = (v: unknown): v is string => typeof v === "string";
const textOrNull = (v: unknown) => v === null || isText(v);
const isTime = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function isNote(n: unknown): n is Note {
  return (
    isObject(n) &&
    isText(n.id) &&
    isText(n.title) &&
    isText(n.body) &&
    isTime(n.updatedAt) &&
    typeof n.pinned === "boolean" &&
    typeof n.favorite === "boolean" &&
    (n.deletedAt === null || isTime(n.deletedAt)) &&
    textOrNull(n.folderId) &&
    textOrNull(n.html) &&
    (n.kind === "note" || n.kind === "code") &&
    isText(n.language) &&
    textOrNull(n.filePath) &&
    textOrNull(n.diskHash)
  );
}

const isFolder = (f: unknown): f is Folder => isObject(f) && isText(f.id) && isText(f.name);

const isPicture = (i: unknown): i is Picture =>
  isObject(i) &&
  isText(i.id) &&
  isText(i.data) &&
  /^data:image\/(png|jpeg|webp|gif);base64,/.test(i.data) &&
  isTime(i.createdAt);

// Reads a backup file. The file is untrusted, so anything unexpected rejects all of it.
export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("This file is not a Nexonith Editor backup, or it is damaged.");
  }
  if (!isObject(data) || data.app !== APP) {
    throw new Error("This file is not a Nexonith Editor backup.");
  }
  if (data.version !== VERSION) {
    throw new Error("This backup was made by a different version of the app.");
  }
  const { notes, folders, images } = data;
  if (
    !Array.isArray(notes) || !notes.every(isNote) ||
    !Array.isArray(folders) || !folders.every(isFolder) ||
    !Array.isArray(images) || !images.every(isPicture)
  ) {
    throw new Error("This backup is damaged and was not restored.");
  }
  return { notes, folders, images };
}

const contentKey = (n: Note, title = n.title) => JSON.stringify([n.kind, title, n.body, n.html]);
const copyTitle = (n: Note) => `${n.title || "Untitled"} (restored)`;

// What has to be added so that everything in the backup exists again.
// Nothing that exists now is ever changed or removed.
export function planRestore(
  current: Pick<Backup, "notes" | "folders">,
  backup: Backup,
  newId: () => string,
) {
  const byId = new Map(current.notes.map((n) => [n.id, n]));
  const contents = new Set(current.notes.map((n) => contentKey(n)));
  const linked = new Set(current.notes.flatMap((n) => n.filePath ?? []));
  const folderIds = new Set(current.folders.map((f) => f.id));

  const notes: Note[] = [];
  let copies = 0;
  for (const note of backup.notes) {
    const existing = byId.get(note.id);
    if (existing) {
      // Unchanged, or already brought back by an earlier restore.
      if (contentKey(existing) === contentKey(note)) continue;
      if (contents.has(contentKey(note, copyTitle(note)))) continue;
      // A different version is kept next to the current one, not over it.
      copies++;
    }
    const filePath = note.filePath && !linked.has(note.filePath) ? note.filePath : null;
    const added: Note = {
      ...note,
      id: existing ? newId() : note.id,
      title: existing ? copyTitle(note) : note.title,
      filePath,
      // Forgotten on purpose: saving to a differing file then asks before overwriting.
      diskHash: null,
    };
    notes.push(added);
    byId.set(added.id, added);
    contents.add(contentKey(added));
    if (filePath) linked.add(filePath);
  }
  return {
    notes,
    copies,
    folders: backup.folders.filter((f) => !folderIds.has(f.id)),
    images: backup.images,
  };
}
