import { useState } from "react";
import type { SaveState } from "../../services/notesDb";
import type { Note } from "./types";

type Props = {
  tabs: Note[];
  note: Note;
  saveState: SaveState;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onChange: (id: string, change: Partial<Note>) => void;
  onDelete: (id: string) => void;
};

const saveText: Record<SaveState, string> = {
  saved: "Saved",
  saving: "Saving…",
  error: "Not saved. Edit the note to try again.",
};

export function NoteEditor({ tabs, note, saveState, onSelect, onClose, onChange, onDelete }: Props) {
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
        <button
          type="button"
          onClick={() => (confirming ? onDelete(note.id) : setConfirmId(note.id))}
          onBlur={() => setConfirmId(null)}
          onMouseLeave={() => setConfirmId(null)}
        >
          {confirming ? "Click again to delete" : "Delete"}
        </button>
      </div>
      <div className="detail">
        <input
          className="title"
          aria-label="Note title"
          placeholder="Untitled"
          value={note.title}
          onChange={(e) => onChange(note.id, { title: e.target.value })}
        />
        <textarea
          key={`${note.id}-${wrap}`}
          aria-label="Note content"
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
