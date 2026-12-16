import { useState } from "react";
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
  trashed,
  onTrash,
  onRestore,
  onDeleteForever,
}: Props) {
  const [wrap, setWrap] = useState(true);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const words = note.body.trim() ? note.body.trim().split(/\s+/).length : 0;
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
        <button type="button" aria-pressed={wrap} onClick={() => setWrap(!wrap)}>
          Word wrap: {wrap ? "on" : "off"}
        </button>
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
          aria-label="Note title"
          readOnly={trashed}
          placeholder="Untitled"
          value={note.title}
          onChange={(e) => onChange(note.id, { title: e.target.value })}
        />
        <textarea
          key={`${note.id}-${wrap}`}
          aria-label="Note content"
          readOnly={trashed}
          placeholder="Start writing"
          wrap={wrap ? "soft" : "off"}
          value={note.body}
          onChange={(e) => onChange(note.id, { body: e.target.value })}
        />
      </div>
      <div className="status">
        <span role="status">{saveText[saveState]}</span>
        <span>
          {words} words, {note.body.length} characters
        </span>
      </div>
    </div>
  );
}
