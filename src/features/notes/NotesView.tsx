import { useEffect, useRef, useState } from "react";
import { sections, type SectionId } from "../../app/sections";
import {
  loadNotes,
  onSaveState,
  queueDelete,
  queueSave,
  type SaveState,
} from "../../services/notesDb";
import { NoteEditor } from "./NoteEditor";
import type { Note } from "./types";

type Props = { section: SectionId; onShowAll: () => void };

export function NotesView({ section, onShowAll }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const empty = sections.find((s) => s.id === section)!.empty;

  useEffect(() => {
    onSaveState(setSaveState);
    loadNotes()
      .then((saved) => {
        setNotes(saved);
        setLoadState("ready");
      })
      .catch((error) => {
        console.error("Could not load notes:", error);
        setLoadState("error");
      });
  }, []);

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
    queueDelete(id);
    setNotes((list) => list.filter((n) => n.id !== id));
  }

  function create() {
    if (loadState !== "ready") return;
    const note = { id: crypto.randomUUID(), title: "", body: "", updatedAt: Date.now() };
    setNotes((list) => [note, ...list]);
    queueSave(note);
    open(note.id);
    setQuery("");
    onShowAll();
  }

  function update(id: string, change: Partial<Note>) {
    const current = notes.find((n) => n.id === id);
    if (!current) return;
    const next = { ...current, ...change, updatedAt: Date.now() };
    setNotes((list) => list.map((n) => (n.id === id ? next : n)));
    queueSave(next);
  }

  const browsing = section === "all" || section === "recent";

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key === "n") {
        event.preventDefault();
        create();
      } else if (key === "w" && browsing && selected) {
        event.preventDefault();
        close(selected.id);
      } else if (key === "f") {
        event.preventDefault();
        if (!browsing) onShowAll();
        requestAnimationFrame(() => searchRef.current?.focus());
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (section === "settings") return null;
  if (!browsing) return <p className="empty">{empty}</p>;
  if (loadState === "loading") return <p className="empty">Loading notes…</p>;
  if (loadState === "error") {
    return (
      <p className="empty" role="alert">
        Could not open the notes database. Restart the app to try again.
      </p>
    );
  }

  return (
    <div className="browser">
      <div className="list">
        <div className="list-tools">
          <input
            ref={searchRef}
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
          saveState={saveState}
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
