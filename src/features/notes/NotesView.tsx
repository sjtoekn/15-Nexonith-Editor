import { useEffect, useRef, useState } from "react";
import { sections, type SectionId } from "../../app/sections";
import {
  loadNotes,
  onSaveState,
  queueDelete,
  queueSave,
  saveNow,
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
  const [confirmEmpty, setConfirmEmpty] = useState(false);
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

  const inTrash = section === "trash";
  const text = query.trim().toLowerCase();
  const inSection = (n: Note) =>
    inTrash
      ? n.deletedAt !== null
      : n.deletedAt === null &&
        (section === "favorites" ? n.favorite : section === "pinned" ? n.pinned : true);
  const matches = notes
    .filter(inSection)
    .filter((n) => `${n.title}\n${n.body}`.toLowerCase().includes(text));
  if (section === "recent") matches.sort((a, b) => b.updatedAt - a.updatedAt);
  else if (inTrash) matches.sort((a, b) => (b.deletedAt ?? 0) - (a.deletedAt ?? 0));
  else matches.sort((a, b) => Number(b.pinned) - Number(a.pinned)); // stable: keeps newest-first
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

  // Moves a note to the Trash (or back out of it).
  function trash(id: string) {
    close(id);
    update(id, { deletedAt: Date.now() });
  }

  function restore(id: string) {
    close(id);
    update(id, { deletedAt: null });
  }

  function removeForever(id: string) {
    close(id);
    queueDelete(id);
    setNotes((list) => list.filter((n) => n.id !== id));
  }

  function emptyTrash() {
    for (const n of notes) if (n.deletedAt !== null) removeForever(n.id);
    setConfirmEmpty(false);
  }

  function create() {
    if (loadState !== "ready") return;
    const note: Note = {
      id: crypto.randomUUID(),
      title: "",
      body: "",
      updatedAt: Date.now(),
      pinned: false,
      favorite: false,
      deletedAt: null,
    };
    setNotes((list) => [note, ...list]);
    queueSave(note);
    open(note.id);
    setQuery("");
    onShowAll();
  }

  function update(id: string, change: Partial<Note>) {
    const current = notes.find((n) => n.id === id);
    if (!current) return;
    // Only real edits change "last updated"; pin, favorite and trash do not.
    const edited = "title" in change || "body" in change;
    const next = { ...current, ...change, updatedAt: edited ? Date.now() : current.updatedAt };
    setNotes((list) => list.map((n) => (n.id === id ? next : n)));
    queueSave(next);
  }

  const browsing = section !== "folders" && section !== "settings";

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!event.metaKey || event.altKey || event.ctrlKey || event.shiftKey) return;
      const key = event.key.toLowerCase();
      if (key === "s") {
        event.preventDefault();
        void saveNow();
      } else if (key === "n") {
        event.preventDefault();
        if (!inTrash) create();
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
          {inTrash ? (
            <button
              type="button"
              disabled={matches.length === 0}
              onClick={() => (confirmEmpty ? emptyTrash() : setConfirmEmpty(true))}
              onBlur={() => setConfirmEmpty(false)}
            >
              {confirmEmpty ? "Click again to confirm" : "Empty Trash"}
            </button>
          ) : (
            <button type="button" className="primary" onClick={create}>
              New note
            </button>
          )}
        </div>
        {matches.length === 0 ? (
          <p className="empty">{text ? "No notes match your search." : empty}</p>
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
                  <strong>
                    {n.pinned && <span aria-label="Pinned">📌 </span>}
                    {n.favorite && <span aria-label="Favorite">★ </span>}
                    {n.title || "Untitled"}
                  </strong>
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
          trashed={selected.deletedAt !== null}
          onTrash={trash}
          onRestore={restore}
          onDeleteForever={removeForever}
        />
      ) : (
        <p className="empty">Select a note or create a new one.</p>
      )}
    </div>
  );
}
