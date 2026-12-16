import { useSyncExternalStore } from "react";

export type Indent = "2" | "4" | "tab";
export type NoteFont = "system" | "serif" | "mono";
export type EditorPrefs = {
  wrap: boolean;
  indent: Indent;
  fontSize: number;
  lineHeight: number;
  noteFont: NoteFont;
  // Folder that "Save as" starts in for files not saved before.
  saveFolder: string | null;
};

export const FONT_SIZES = [12, 13, 14, 15, 16, 18, 20, 24];
export const LINE_HEIGHTS = [1.3, 1.5, 1.6, 1.8, 2];

const fonts: Record<NoteFont, string> = {
  system: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: 'ui-serif, "New York", Georgia, serif',
  mono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
};

const key = "nexonith.editorPrefs";
const defaults: EditorPrefs = {
  wrap: false,
  indent: "2",
  fontSize: 14,
  lineHeight: 1.6,
  noteFont: "system",
  saveFolder: null,
};

function read(): EditorPrefs {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? "{}");
    return {
      wrap: typeof saved.wrap === "boolean" ? saved.wrap : defaults.wrap,
      indent: ["2", "4", "tab"].includes(saved.indent) ? saved.indent : defaults.indent,
      fontSize: FONT_SIZES.includes(saved.fontSize) ? saved.fontSize : defaults.fontSize,
      lineHeight: LINE_HEIGHTS.includes(saved.lineHeight) ? saved.lineHeight : defaults.lineHeight,
      noteFont: ["system", "serif", "mono"].includes(saved.noteFont)
        ? saved.noteFont
        : defaults.noteFont,
      saveFolder: typeof saved.saveFolder === "string" ? saved.saveFolder : defaults.saveFolder,
    };
  } catch {
    return defaults;
  }
}

let current = read();

// Both editors take their text style from these CSS variables.
export function applyEditorStyle() {
  const style = document.documentElement.style;
  style.setProperty("--editor-size", `${current.fontSize}px`);
  style.setProperty("--editor-line", String(current.lineHeight));
  style.setProperty("--note-font", fonts[current.noteFont]);
}

export function getEditorPrefs() {
  return current;
}

// One size up or down; 0 goes back to the default.
export function stepFontSize(step: -1 | 0 | 1) {
  const index = FONT_SIZES.indexOf(current.fontSize) + step;
  const size = step === 0 ? defaults.fontSize : FONT_SIZES[index];
  if (size !== undefined) setEditorPrefs({ fontSize: size });
}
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
  applyEditorStyle();
  listeners.forEach((listener) => listener());
}

// Editor settings, shared by every open note and code file.
export function useEditorPrefs() {
  return useSyncExternalStore(subscribe, () => current);
}
