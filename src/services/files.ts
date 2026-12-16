import { open, save } from "@tauri-apps/plugin-dialog";
import { exists, readTextFile, writeTextFile } from "@tauri-apps/plugin-fs";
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
      files.push({ path, text: await readTextFile(path) });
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
export async function pickSavePath(title: string, language: string, current: string | null) {
  const ext = extensionFor[language] ?? "txt";
  const name = title.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ").trim() || "Untitled";
  return save({
    title: "Save as",
    defaultPath: current ?? (name.includes(".") ? name : `${name}.${ext}`),
    filters: [
      { name: "Code and text", extensions: [ext] },
      { name: "All files", extensions: ["*"] },
    ],
  });
}

export function showInFolder(path: string) {
  return revealItemInDir(path);
}
