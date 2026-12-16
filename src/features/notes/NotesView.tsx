import { useState } from "react";
import { sections, type SectionId } from "../../app/sections";

type Note = { id: string; title: string; body: string; updatedAt: number };

type Props = { section: SectionId; onNewNote: () => void };

export function NotesView({ section, onNewNote }: Props) {
  // Kept in memory only until SQLite is added.
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const empty = sections.find((s) => s.id === section)!.empty;

  if (section !== "all" && section !== "recent") {
    return <p className="empty">{empty}</p>;
  }

  const text = query.trim().toLowerCase();
  const matches = notes.filter((n) => `${n.title}\n${n.body}`.toLowerCase().includes(text));
  if (section === "recent") matches.sort((a, b) => b.updatedAt - a.updatedAt);
  const selected = matches.find((n) => n.id === selectedId);

  function create() {
    const note = { id: crypto.randomUUID(), title: "", body: "", updatedAt: Date.now() };
    setNotes((list) => [note, ...list]);
    setSelectedId(note.id);
    setQuery("");
    onNewNote();
  }

  function update(id: string, change: Partial<Note>) {
    setNotes((list) =>
      list.map((n) => (n.id === id ? { ...n, ...change, updatedAt: Date.now() } : n)),
    );
  }

  return (
    <div className="browser">
      <div className="list">
        <div className="list-tools">
          <input
            type="search"
            aria-label="Search notes"
            placeholder="Search notes"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="button" className="primary" onClick={create}>
            New note
          </button>
        </div>
        {matches.length === 0 ? (
          <p className="empty">{notes.length ? "No notes match your search." : empty}</p>
        ) : (
          <ul>
            {matches.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className="note-row"
                  aria-current={n.id === selectedId ? "true" : undefined}
                  onClick={() => setSelectedId(n.id)}
                >
                  <strong>{n.title || "Untitled"}</strong>
                  <span>{n.body || "No content"}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {selected ? (
        <div className="detail">
          <input
            className="title"
            aria-label="Note title"
            placeholder="Untitled"
            value={selected.title}
            onChange={(e) => update(selected.id, { title: e.target.value })}
          />
          <textarea
            aria-label="Note content"
            placeholder="Start writing"
            value={selected.body}
            onChange={(e) => update(selected.id, { body: e.target.value })}
          />
          <small>Not saved. Notes are lost when you close the app.</small>
        </div>
      ) : (
        <p className="empty">Select a note or create a new one.</p>
      )}
    </div>
  );
}
