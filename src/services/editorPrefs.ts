import { useSyncExternalStore } from "react";

export type Indent = "2" | "4" | "tab";
export type EditorPrefs = { wrap: boolean; indent: Indent };

const key = "nexonith.editorPrefs";
const defaults: EditorPrefs = { wrap: false, indent: "2" };

function read(): EditorPrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    return {
      wrap: typeof saved.wrap === "boolean" ? saved.wrap : defaults.wrap,
      indent: ["2", "4", "tab"].includes(saved.indent) ? saved.indent : defaults.indent,
    };
  } catch {
    return defaults;
  }
}

let current = read();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function setEditorPrefs(change: Partial<EditorPrefs>) {
  current = { ...current, ...change };
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {
    // Settings still apply for this session if storage is unavailable.
  }
  listeners.forEach((listener) => listener());
}

// Code editor settings (word wrap, indentation), shared by every open code file.
export function useEditorPrefs() {
  return useSyncExternalStore(subscribe, () => current);
}
