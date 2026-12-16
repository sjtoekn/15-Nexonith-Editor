// Runs the real save queue against real SQLite with the real migrations.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { test } from "node:test";
import type { Note } from "../src/features/notes/types.ts";

const migrations = new URL("../src-tauri/migrations/", import.meta.url);
const files = readdirSync(migrations).sort();
const sql = (name: string) => readFileSync(new URL(name, migrations), "utf8");

const database = new DatabaseSync(":memory:");
for (const name of files) database.exec(sql(name));

let failWrites = false;

// Stands in for the Tauri SQL plugin.
const bind = (values: unknown[]) =>
  values.length ? [Object.fromEntries(values.map((v, i) => [`$${i + 1}`, v]))] : [];
Object.assign(globalThis, {
  window: {
    __TAURI_INTERNALS__: {
      async invoke(command: string, args: { query: string; values: never[]; db: string }) {
        if (command === "plugin:sql|load") return args.db;
        if (command === "plugin:sql|select") {
          return database.prepare(args.query).all(...(bind(args.values) as never[]));
        }
        if (failWrites) throw new Error("disk full");
        const done = database.prepare(args.query).run(...(bind(args.values) as never[]));
        return [Number(done.changes), Number(done.lastInsertRowid)];
      },
    },
  },
});

const db = await import("../src/services/notesDb.ts");
console.error = () => {}; // the failures below are on purpose

const note = (change: Partial<Note> = {}): Note => ({
  id: "a", title: "T", body: "B", updatedAt: 1, pinned: false, favorite: true, deletedAt: null,
  folderId: null, html: null, kind: "note", language: "plain", filePath: null, diskHash: null,
  ...change,
});

test("a saved note loads back unchanged, including unusual text", async () => {
  const odd = note({ title: "සිංහල 'quote' \"two\"; DROP TABLE notes;--", body: "a\r\nb 😀" });
  db.queueSave(odd);
  await db.saveNow();
  assert.deepEqual((await db.loadNotes())[0], odd);
});

test("the newest of many quick edits wins", async () => {
  for (let i = 0; i <= 200; i++) db.queueSave(note({ body: `v${i}` }));
  await db.saveNow();
  assert.equal((await db.loadNotes())[0].body, "v200");
});

test("a failed write is reported, kept and written on retry", async () => {
  let state = "";
  db.onSaveState((s) => (state = s));
  failWrites = true;
  db.queueSave(note({ body: "important" }));
  await db.saveNow();
  assert.equal(state, "error");
  assert.equal(db.hasUnsavedChanges(), true);
  failWrites = false;
  await db.saveNow();
  assert.equal(db.hasUnsavedChanges(), false);
  assert.equal((await db.loadNotes())[0].body, "important");
});

test("deleting a folder keeps its notes, and counts as unsaved until written", async () => {
  db.queueFolderSave({ id: "f", name: "Work" });
  assert.equal(db.hasUnsavedChanges(), true);
  db.queueSave(note({ folderId: "f" }));
  await db.saveNow();
  db.queueFolderDelete("f");
  await db.saveNow();
  assert.equal(db.hasUnsavedChanges(), false);
  assert.deepEqual(await db.loadFolders(), []);
  const notes = await db.loadNotes();
  assert.equal(notes.length, 1);
  assert.equal(notes[0].folderId, null);
});

test("restoring the same items twice does not duplicate or overwrite", async () => {
  const added = {
    notes: [note({ id: "r" })],
    folders: [{ id: "g", name: "Restored" }],
    images: [{ id: "i", data: "data:image/png;base64,AA==", createdAt: 1 }],
  };
  await db.addRestored(added);
  await db.addRestored(added);
  const data = await db.loadBackupData();
  assert.equal(data.notes.length, 2);
  assert.equal(data.folders.length, 1);
  assert.equal(data.images.length, 1);
});

test("delete forever removes only that note", async () => {
  db.queueDelete("r");
  await db.saveNow();
  assert.deepEqual((await db.loadNotes()).map((n) => n.id), ["a"]);
});

test("upgrading a first-version database keeps its notes", () => {
  const old = new DatabaseSync(":memory:");
  old.exec(sql(files[0]));
  old.exec("INSERT INTO notes (id, title, body, created_at, updated_at) VALUES ('o','t','b',1,1)");
  for (const name of files.slice(1)) old.exec(sql(name));
  const row = old.prepare("SELECT body, kind, content FROM notes").get();
  assert.deepEqual({ ...row }, { body: "b", kind: "note", content: null });
});
