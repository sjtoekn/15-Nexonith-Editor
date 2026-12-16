import assert from "node:assert/strict";
import { test } from "node:test";
import { parseBackup, planRestore, serializeBackup } from "../src/services/backupFormat.ts";

test("backup round trip, restore rules and damaged files", () => {
  const n = (o = {}) => ({ id: "a", title: "T", body: "B", updatedAt: 1, pinned: false, favorite: false,
    deletedAt: null, folderId: null, html: null, kind: "note", language: "plain", filePath: null, diskHash: null, ...o });
  let k = 0; const id = () => "new" + k++;
  const pic = (i: string) => ({ id: i, data: "data:image/png;base64,AA==", createdAt: 1 });
  const b = parseBackup(serializeBackup({ notes: [n({ html: '<img data-image-id="p">' })], folders: [{ id: "f", name: "F" }], images: [pic("p"), pic("unused")] }));
  assert.deepEqual(b.images.map((i: any) => i.id), ["p"]);
  // empty database: everything comes back with the same ids
  let p = planRestore({ notes: [], folders: [] }, b, id);
  assert.equal(p.notes[0].id, "a"); assert.equal(p.folders.length, 1); assert.equal(p.copies, 0);
  // restoring twice adds nothing
  assert.equal(planRestore(p, b, id).notes.length, 0);
  // edited since the backup: current kept, old one added as a copy, only once
  const cur = { notes: [n({ body: "newer" })], folders: [] };
  p = planRestore(cur, { notes: [n()], folders: [], images: [] }, id);
  assert.equal(p.copies, 1); assert.equal(p.notes[0].title, "T (restored)"); assert.notEqual(p.notes[0].id, "a");
  assert.equal(planRestore({ notes: [...cur.notes, ...p.notes], folders: [] }, { notes: [n()], folders: [], images: [] }, id).notes.length, 0);
  // two identical notes in a backup both come back
  assert.equal(planRestore({ notes: [], folders: [] }, { notes: [n(), n({ id: "c" })], folders: [], images: [] }, id).notes.length, 2);
  // two notes never link to one file
  p = planRestore({ notes: [n({ body: "x", filePath: "/f", kind: "code" })], folders: [] },
    { notes: [n({ kind: "code", filePath: "/f", diskHash: "h" })], folders: [], images: [] }, id);
  assert.equal(p.notes[0].filePath, null); assert.equal(p.notes[0].diskHash, null);
  for (const bad of ["x", "{}", '{"app":"nexonith-editor","version":9}', JSON.stringify({ app: "nexonith-editor", version: 1, notes: [{}], folders: [], images: [] }),
    JSON.stringify({ app: "nexonith-editor", version: 1, notes: [], folders: [], images: [{ id: "z", data: "https://x", createdAt: 1 }] })])
    assert.throws(() => parseBackup(bad));
});
