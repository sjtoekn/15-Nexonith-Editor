import { open, save } from "@tauri-apps/plugin-dialog";
import { exists, readDir, readTextFile, stat, writeTextFile } from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";

export function baseName(path: string) {
  return path.split(/[\\/]/).pop() || path;
}

const byExtension: Record<string, string> = {
  js: "javascript", mjs: "javascript", cjs: "javascript", jsx: "javascript",
  ts: "typescript", tsx: "typescript", mts: "typescript",
  html: "html", htm: "html",
  css: "css",
  json: "json",
  py: "python",
  rs: "rust",
  sql: "sql",
  md: "markdown", markdown: "markdown",
};

const extensionFor: Record<string, string> = {
  javascript: "js", typescript: "ts", html: "html", css: "css", json: "json",
  python: "py", rust: "rs", sql: "sql", markdown: "md", plain: "txt",
};

export function languageForFile(name: string) {
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  return byExtension[ext] ?? "plain";
}

export type OpenedFile = { path: string; text: string };

const MAX_FILE_BYTES = 20 * 1024 * 1024;

// Reads a text file. Refuses very large and binary files, which a save would damage.
export async function readText(path: string) {
  if ((await stat(path)).size > MAX_FILE_BYTES) throw new Error("File is larger than 20 MB");
  const text = await readTextFile(path);
  if (text.includes("\u0000") || text.includes("\uFFFD")) throw new Error("Not a text file");
  return text;
}

// Asks for a folder. Access covers everything inside it. Null means cancelled.
export function pickFolder() {
  return open({ title: "Open folder", directory: true, recursive: true });
}

export type Entry = { name: string; path: string; isFolder: boolean };

// Build output and dependencies are left out, as are hidden (dot) entries.
const SKIPPED = new Set(["node_modules", "target", "dist"]);

// One level of a folder: folders first, then files, by name.
export async function listFolder(path: string): Promise<Entry[]> {
  const entries = await readDir(path);
  return entries
    .filter((e) => (e.isDirectory || e.isFile) && !e.name.startsWith("."))
    .filter((e) => !(e.isDirectory && SKIPPED.has(e.name)))
    .map((e) => ({
      name: e.name,
      path: `${path.replace(/\/$/, "")}/${e.name}`,
      isFolder: e.isDirectory,
    }))
    .sort(
      (a, b) => Number(b.isFolder) - Number(a.isFolder) || a.name.localeCompare(b.name),
    );
}

// Asks for one or more files and reads them as text. Files that cannot be read
// as text (pictures, programs...) are reported in `failed`. Null means cancelled.
export async function pickFiles(title = "Open file", extensions?: string[]) {
  const filters = extensions && [{ name: "Documents", extensions }];
  const picked = await open({ title, filters, multiple: true, directory: false });
  if (!picked) return null;
  const paths = Array.isArray(picked) ? picked : [picked];
  const files: OpenedFile[] = [];
  const failed: string[] = [];
  for (const path of paths) {
    try {
      files.push({ path, text: await readText(path) });
    } catch (error) {
      console.error("Could not read file:", path, error);
      failed.push(baseName(path));
    }
  }
  return { files, failed };
}

export function writeFile(path: string, text: string) {
  return writeTextFile(path, text);
}

// Short fingerprint (FNV-1a plus length). Used to notice changes, not for security.
export function hashText(text: string) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  return `${text.length}:${(hash >>> 0).toString(16)}`;
}

// The file's current text, or null if it no longer exists. Throws if unreadable.
export async function readIfExists(path: string) {
  return (await exists(path)) ? readTextFile(path) : null;
}

// Asks where to save. Null means cancelled.
export async function pickSavePath(
  title: string,
  language: string,
  current: string | null,
  folder: string | null,
) {
  const ext = extensionFor[language] ?? "txt";
  const name = title.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").trim() || "Untitled";
  const fileName = name.includes(".") ? name : `${name}.${ext}`;
  return save({
    title: "Save as",
    defaultPath: current ?? (folder ? `${folder.replace(/\/$/, "")}/${fileName}` : fileName),
    filters: [
      { name: "Code and text", extensions: [ext] },
      { name: "All files", extensions: ["*"] },
    ],
  });
}

export function showInFolder(path: string) {
  return revealItemInDir(path);
}
