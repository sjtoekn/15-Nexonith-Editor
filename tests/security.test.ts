import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));

const opened: string[] = [];
Object.assign(globalThis, {
  window: {
    __TAURI_INTERNALS__: {
      async invoke(_command: string, args: { url: string }) {
        opened.push(args.url);
      },
    },
  },
});
const { openExternal } = await import("../src/services/openLink.ts");

test("only web and mail links are opened", async () => {
  for (const bad of ["javascript:alert(1)", "file:///etc/passwd", "data:text/html,x",
    "vscode://x", " JavaScript:alert(1)", "/relative", "", null]) {
    await openExternal(bad);
  }
  assert.deepEqual(opened, []);
  await openExternal("https://example.com/");
  await openExternal("mailto:a@example.com");
  assert.equal(opened.length, 2);
});

test("content security policy blocks remote and inline scripts", () => {
  const csp: string = json("../src-tauri/tauri.conf.json").app.security.csp;
  assert.match(csp, /(^|; )script-src 'self'(;|$)/);
  assert.match(csp, /object-src 'none'/);
  assert.doesNotMatch(csp, /unsafe-eval|https:|\*/);
});

test("no permission gives blanket file or shell access", () => {
  const { permissions } = json("../src-tauri/capabilities/default.json");
  const text = JSON.stringify(permissions);
  assert.doesNotMatch(text, /shell:|fs:default|fs:allow-.*recursive|\$HOME|"\*\*?"/);
  const scope = permissions.find((p: unknown) => typeof p === "object");
  assert.ok(scope.allow.every((p: string) => p.startsWith("$APPDATA/backups")));
});
