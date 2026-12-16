import { useState } from "react";
import { sections, type SectionId } from "../../app/sections";
import { NoteEditor } from "./NoteEditor";
import type { Note } from "./types";

type Props = { section: SectionId; onNewNote: () => void };

export function NotesView({ section, onNewNote }: Props) {
  // Kept in memory only until SQLite is added.
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const empty = sections.find((s) => s.id === section)!.empty;

  if (section !== "all" && section !== "recent") {
    return <p className="empty">{empty}</p>;
  }

  const text = query.trim().toLowerCase();
  const matches = notes.filter((n) => `${n.title}\n${n.body}`.toLowerCase().includes(text));
  if (section === "recent") matches.sort((a, b) => b.updatedAt - a.updatedAt);
  const selected = notes.find((n) => n.id === selectedId);
  const tabs = openIds.flatMap((id) => notes.find((n) => n.id === id) ?? []);

  function open(id: string) {
    setOpenIds((ids) => (ids.includes(id) ? ids : [...ids, id]));
    setSelectedId(id);
  }

  function close(id: string) {
    const rest = openIds.filter((openId) => openId !== id);
    setOpenIds(rest);
    if (id === selectedId) {
      setSelectedId(rest[Math.min(openIds.indexOf(id), rest.length - 1)] ?? null);
    }
  }

  function remove(id: string) {
    close(id);
    setNotes((list) => list.filter((n) => n.id !== id));
  }

  function create() {
    const note = { id: crypto.randomUUID(), title: "", body: "", updatedAt: Date.now() };
    setNotes((list) => [note, ...list]);
    open(note.id);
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
                  onClick={() => open(n.id)}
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
        <NoteEditor
          tabs={tabs}
          note={selected}
          onSelect={setSelectedId}
          onClose={close}
          onChange={update}
          onDelete={remove}
        />
      ) : (
        <p className="empty">Select a note or create a new one.</p>
      )}
    </div>
  );
}
