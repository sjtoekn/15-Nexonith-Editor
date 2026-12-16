import { useEffect, useRef, useState } from "react";
import { sections, type SectionId } from "../../app/sections";
import {
  loadFolders,
  loadNotes,
  onSaveState,
  queueDelete,
  queueFolderDelete,
  queueFolderSave,
  queueSave,
  saveNow,
  type SaveState,
} from "../../services/notesDb";
import { NoteEditor } from "./NoteEditor";
import type { Folder, Note } from "./types";

type Props = { section: SectionId; onShowAll: () => void };

// Number of pictures in a note, read from its saved HTML.
function imageCount(note: Note) {
  return note.html?.match(/data-image-id=/g)?.length ?? 0;
}

export function NotesView({ section, onShowAll }: Props) {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">("loading");
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [query, setQuery] = useState("");
  const [confirmEmpty, setConfirmEmpty] = useState(false);
  const [folders, setFolders] = useState<Folder[]>([]);
  // A folder id, or "none" for notes that are not in any folder.
  const [folderView, setFolderView] = useState<string>("none");
  const [confirmFolder, setConfirmFolder] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const empty = sections.find((s) => s.id === section)!.empty;

  useEffect(() => {
    onSaveState(setSaveState);
    Promise.all([loadNotes(), loadFolders()])
      .then(([saved, savedFolders]) => {
        setNotes(saved);
        setFolders(savedFolders);
        setLoadState("ready");
      })
      .catch((error) => {
        console.error("Could not load notes:", error);
        setLoadState("error");
      });
  }, []);

  const inTrash = section === "trash";
  const text = query.trim().toLowerCase();
  const folderIds = new Set(folders.map((f) => f.id));
  const currentFolder = folders.find((f) => f.id === folderView);
  const inFolder = (n: Note) =>
    currentFolder
      ? n.folderId === currentFolder.id
      : n.folderId === null || !folderIds.has(n.folderId);
  // Code files live in the Code section; All Notes and Folders list notes only.
  const inKind = (n: Note) =>
    section === "code"
      ? n.kind === "code"
      : section === "all" || section === "folders"
        ? n.kind === "note"
        : true;
  const inSection = (n: Note) =>
    inTrash
      ? n.deletedAt !== null
      : n.deletedAt === null &&
        inKind(n) &&
        (section === "favorites"
          ? n.favorite
          : section === "pinned"
            ? n.pinned
            : section === "folders"
              ? inFolder(n)
              : true);
  const matches = notes
    .filter(inSection)
    .filter((n) => !text || `${n.title}\n${n.body}`.toLowerCase().includes(text));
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

  function createFolder() {
    const folder = { id: crypto.randomUUID(), name: "New folder" };
    setFolders((list) => [...list, folder]);
    setFolderView(folder.id);
    queueFolderSave(folder);
  }

  function renameFolder(id: string, name: string) {
    setFolders((list) => list.map((f) => (f.id === id ? { ...f, name } : f)));
    queueFolderSave({ id, name });
  }

  function deleteFolder(id: string) {
    const moved = notes.filter((n) => n.folderId === id);
    setNotes((list) => list.map((n) => (n.folderId === id ? { ...n, folderId: null } : n)));
    setFolders((list) => list.filter((f) => f.id !== id));
    setFolderView("none");
    setConfirmFolder(false);
    for (const n of moved) queueSave({ ...n, folderId: null });
    queueFolderDelete(id);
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
      html: null,
      folderId: section === "folders" && currentFolder ? currentFolder.id : null,
      kind: section === "code" ? "code" : "note",
      language: "plain",
    };
    setNotes((list) => [note, ...list]);
    queueSave(note);
    open(note.id);
    setQuery("");
    if (section !== "folders" && section !== "code") onShowAll();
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

  const browsing = section !== "settings";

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
        // Inside a code file ⌘F opens the editor's own find and replace panel.
        if (event.defaultPrevented || (event.target as Element | null)?.closest?.(".cm-editor")) return;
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
        {section === "folders" && (
          <div className="folder-bar">
            <div className="folder-tabs" role="tablist" aria-label="Folders">
              {[{ id: "none", name: "No folder" }, ...folders].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="tab"
                  aria-selected={f.id === folderView || (f.id === "none" && !currentFolder)}
                  onClick={() => {
                    setFolderView(f.id);
                    setConfirmFolder(false);
                  }}
                >
                  {f.name || "Untitled folder"}
                </button>
              ))}
              <button type="button" onClick={createFolder}>
                + Folder
              </button>
            </div>
            {currentFolder && (
              <div className="folder-edit">
                <input
                  autoComplete="off"
                  aria-label="Folder name"
                  value={currentFolder.name}
                  onChange={(e) => renameFolder(currentFolder.id, e.target.value)}
                />
                <button
                  type="button"
                  onClick={() =>
                    confirmFolder ? deleteFolder(currentFolder.id) : setConfirmFolder(true)
                  }
                  onBlur={() => setConfirmFolder(false)}
                >
                  {confirmFolder ? "Click again" : "Delete folder"}
                </button>
              </div>
            )}
          </div>
        )}
        <div className="list-tools">
          <input
            ref={searchRef}
            type="search"
            autoComplete="off"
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
              {section === "code" ? "New file" : "New note"}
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
                  <span>
                    {imageCount(n) > 0 && (
                      <span aria-label="Contains images">
                        🖼 {imageCount(n) > 1 ? `${imageCount(n)} images` : "Image"}
                        {n.body ? " · " : ""}
                      </span>
                    )}
                    {n.body.slice(0, 200) || (imageCount(n) > 0 ? "" : "No content")}
                  </span>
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
          folders={folders}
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
