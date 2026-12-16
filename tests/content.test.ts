import assert from "node:assert/strict";
import { test } from "node:test";
import { lineEndingOf, withLineEnding } from "../src/features/notes/lineEndings.ts";
import { hashText, languageForFile } from "../src/services/files.ts";

test("Windows line endings survive an edit", () => {
  const ending = lineEndingOf("a\r\nb", "\n");
  assert.equal(withLineEnding("a\nb!\nc", ending), "a\r\nb!\r\nc");
  // Joining everything into one line must not forget the file's style.
  assert.equal(lineEndingOf("ab", ending), "\r\n");
  assert.equal(withLineEnding("a\nb", lineEndingOf("a\nb", "\n")), "a\nb");
});

test("changes are noticed and languages are recognised", () => {
  assert.notEqual(hashText("a"), hashText("b"));
  assert.equal(languageForFile("x.TS"), "typescript");
  assert.equal(languageForFile("Makefile"), "plain");
});
