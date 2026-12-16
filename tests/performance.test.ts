// Generous limits: these catch something becoming far slower, not small differences.
import assert from "node:assert/strict";
import { test } from "node:test";
import type { Note } from "../src/features/notes/types.ts";
import { parseBackup, planRestore, serializeBackup } from "../src/services/backupFormat.ts";
import { hashText } from "../src/services/files.ts";

const notes: Note[] = Array.from({ length: 5000 }, (_, i) => ({
  id: `n${i}`, title: `Note ${i}`, body: "some words here ".repeat(300), updatedAt: i,
  pinned: false, favorite: false, deletedAt: null, folderId: null, html: null, kind: "note",
  language: "plain", filePath: null, diskHash: null,
}));

function within(limit: number, job: () => void) {
  const start = performance.now();
  job();
  const took = performance.now() - start;
  assert.ok(took < limit, `took ${took.toFixed(0)} ms, limit ${limit} ms`);
}

test("backup and restore of 5000 notes (24 MB)", () => {
  within(5000, () => {
    const backup = parseBackup(serializeBackup({ notes, folders: [], images: [] }));
    assert.equal(planRestore({ notes, folders: [] }, backup, () => "x").notes.length, 0);
  });
});

test("searching 5000 notes", () => {
  within(1000, () => {
    notes.filter((n) => `${n.title}\n${n.body}`.toLowerCase().includes("not there"));
  });
});

test("fingerprinting a 20 MB file", () => {
  const big = "x".repeat(20 * 1024 * 1024);
  within(2000, () => void hashText(big));
});
