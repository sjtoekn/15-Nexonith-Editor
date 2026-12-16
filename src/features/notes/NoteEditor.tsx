import { useDeferredValue, useState } from "react";
import { baseName } from "../../services/files";
import { setEditorPrefs, useEditorPrefs, type Indent } from "../../services/editorPrefs";
import { CodeEditor } from "./CodeEditor";
import { languages } from "./languages";
import { RichEditor } from "./RichEditor";
import type { SaveState } from "../../services/notesDb";
import type { Folder, Note } from "./types";

type Props = {
  tabs: Note[];
  note: Note;
  folders: Folder[];
  saveState: SaveState;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onChange: (id: string, change: Partial<Note>) => void;
  // For a linked code file: whether the editor copy differs from the file on disk (null = unknown).
  fileDirty: boolean | null;
  onSaveAs: (id: string) => void;
  onReveal: (id: string) => void;
  trashed: boolean;
  onTrash: (id: string) => void;
  onRestore: (id: string) => void;
  onDeleteForever: (id: string) => void;
};

const saveText: Record<SaveState, string> = {
  saved: "Saved",
  saving: "Saving…",
  error: "Not saved. Edit the note to try again.",
};

export function NoteEditor({
  tabs,
  note,
  folders,
  saveState,
  onSelect,
  onClose,
  onChange,
  fileDirty,
  onSaveAs,
  onReveal,
  trashed,
  onTrash,
  onRestore,
  onDeleteForever,
}: Props) {
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const isCode = note.kind === "code";
  const prefs = useEditorPrefs();
  // Counting is deferred so typing stays fast in very large notes and files.
  const counted = useDeferredValue(note.body);
  const words = counted.trim() ? counted.trim().split(/\s+/).length : 0;
  const lines = counted.split("\n").length;
  const confirming = confirmId === note.id;

  return (
    <div className="editor">
      <div className="tabs">
        {tabs.map((tab) => (
          <div key={tab.id} className={tab.id === note.id ? "tab active" : "tab"}>
            <button type="button" aria-current={tab.id === note.id} onClick={() => onSelect(tab.id)}>
              {tab.title || "Untitled"}
            </button>
            <button
              type="button"
              aria-label={`Close ${tab.title || "Untitled"}`}
              onClick={() => onClose(tab.id)}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="toolbar" role="toolbar" aria-label="Note actions">
        {trashed ? (
          <>
            <button type="button" onClick={() => onRestore(note.id)}>
              Restore
            </button>
            <button
              type="button"
              onClick={() => (confirming ? onDeleteForever(note.id) : setConfirmId(note.id))}
              onBlur={() => setConfirmId(null)}
              onMouseLeave={() => setConfirmId(null)}
            >
              {confirming ? "Click again to delete forever" : "Delete forever"}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              aria-pressed={note.pinned}
              onClick={() => onChange(note.id, { pinned: !note.pinned })}
            >
              {note.pinned ? "Unpin" : "Pin"}
            </button>
            <button
              type="button"
              aria-pressed={note.favorite}
              onClick={() => onChange(note.id, { favorite: !note.favorite })}
            >
              {note.favorite ? "Unfavorite" : "Favorite"}
            </button>
            {isCode && (
              <select
                aria-label="Language"
                value={note.language}
                onChange={(e) => onChange(note.id, { language: e.target.value })}
              >
                {languages.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.label}
                  </option>
                ))}
              </select>
            )}
            {isCode && (
              <>
                {!trashed && (
                  <button type="button" onClick={() => onSaveAs(note.id)} title="Save as… (⇧⌘S)">
                    Save as…
                  </button>
                )}
                {note.filePath && (
                  <button type="button" onClick={() => onReveal(note.id)}>
                    Show in Finder
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={prefs.wrap}
                  title="Wrap long lines"
                  onClick={() => setEditorPrefs({ wrap: !prefs.wrap })}
                >
                  Wrap: {prefs.wrap ? "on" : "off"}
                </button>
                <select
                  aria-label="Indentation"
                  value={prefs.indent}
                  onChange={(e) => setEditorPrefs({ indent: e.target.value as Indent })}
                >
                  <option value="2">Spaces: 2</option>
                  <option value="4">Spaces: 4</option>
                  <option value="tab">Tabs</option>
                </select>
              </>
            )}
            <select
              aria-label="Folder"
              value={folders.some((f) => f.id === note.folderId) ? (note.folderId ?? "") : ""}
              onChange={(e) => onChange(note.id, { folderId: e.target.value || null })}
            >
              <option value="">No folder</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name || "Untitled folder"}
                </option>
              ))}
            </select>
            <button type="button" onClick={() => onTrash(note.id)}>
              Move to Trash
            </button>
          </>
        )}
      </div>
      <div className="detail">
        <input
          className="title"
          autoComplete="off"
          aria-label="Note title"
          readOnly={trashed}
          placeholder={isCode ? "Untitled file" : "Untitled"}
          value={note.title}
          onChange={(e) => onChange(note.id, { title: e.target.value })}
        />
        {isCode ? (
          <CodeEditor
            key={note.id}
            note={note}
            readOnly={trashed}
            onChange={(change) => onChange(note.id, change)}
          />
        ) : (
          <RichEditor
            key={note.id}
            note={note}
            readOnly={trashed}
            onChange={(change) => onChange(note.id, change)}
          />
        )}
      </div>
      <div className="status">
        <span role="status">
          {saveText[saveState]}
          {isCode && note.filePath && (
            <span title={note.filePath}>
              {" · "}
              {baseName(note.filePath)}
              {fileDirty === true && " has changes not saved to the file (⌘S)"}
              {fileDirty === false && " saved to file"}
            </span>
          )}
        </span>
        <span>
          {isCode ? `${lines} ${lines === 1 ? "line" : "lines"}` : `${words} words`}, {counted.length} characters
        </span>
      </div>
    </div>
  );
}
