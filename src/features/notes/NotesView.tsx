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
import {
  baseName,
  hashText,
  readIfExists,
  readText,
  type OpenedFile,
  languageForFile,
  pickFiles,
  pickSavePath,
  showInFolder,
  writeFile,
} from "../../services/files";
import { getEditorPrefs } from "../../services/editorPrefs";
import { autoBackup, RESTORED_EVENT } from "../../services/backup";
import { IMPORT_EXTENSIONS, importContent } from "./importNote";
import { FolderTree } from "./FolderTree";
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
  // Message about a file operation that did not work or needs attention.
  const [notice, setNotice] = useState<string | null>(null);
  // The text last read from or written to each linked file, to tell when the editor copy differs.
  const [diskText, setDiskText] = useState<Record<string, string>>({});
  // Code file whose file on disk was changed elsewhere, waiting for a decision.
  const [conflictId, setConflictId] = useState<string | null>(null);
  const opening = useRef(new Set<string>());
  // Latest notes, for code that runs after a dialog has closed.
  const notesRef = useRef<Note[]>([]);
  notesRef.current = notes;
  const empty = sections.find((s) => s.id === section)!.empty;

  useEffect(() => {
    onSaveState(setSaveState);
    const load = () =>
      Promise.all([loadNotes(), loadFolders()]).then(([saved, savedFolders]) => {
        setNotes(saved);
        setFolders(savedFolders);
        setLoadState("ready");
      });
    load().catch((error) => {
      console.error("Could not load notes:", error);
      setLoadState("error");
    });
    const reload = () => {
      load().catch((error) => console.error("Could not reload notes:", error));
    };
    window.addEventListener(RESTORED_EVENT, reload);
    return () => window.removeEventListener(RESTORED_EVENT, reload);
  }, []);

  // One backup a day, checked at start and then hourly while the app stays open.
  useEffect(() => {
    if (loadState !== "ready") return;
    const backUp = () => {
      autoBackup().catch((error) => {
        console.error("Automatic backup failed:", error);
        setNotice("The automatic backup failed. Make one by hand in Settings.");
      });
    };
    backUp();
    const timer = setInterval(backUp, 60 * 60 * 1000);
    return () => clearInterval(timer);
  }, [loadState]);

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
      filePath: null,
      diskHash: null,
    };
    setNotes((list) => [note, ...list]);
    queueSave(note);
    open(note.id);
    setQuery("");
    if (section !== "folders" && section !== "code") onShowAll();
  }

  function update(id: string, change: Partial<Note>) {
    const current = notesRef.current.find((n) => n.id === id);
    if (!current) return;
    // Only real edits change "last updated"; pin, favorite and trash do not.
    const edited = "title" in change || "body" in change;
    const next = { ...current, ...change, updatedAt: edited ? Date.now() : current.updatedAt };
    // A second change before the next render must build on this one.
    notesRef.current = notesRef.current.map((n) => (n.id === id ? next : n));
    setNotes((list) => list.map((n) => (n.id === id ? next : n)));
    queueSave(next);
  }

  // Shows text read from disk as code files (a file that is already open just gets its tab).
  function showFiles(files: OpenedFile[], failedNames: string[]) {
    const messages: string[] = [];
    if (failedNames.length) {
      messages.push(`Could not open ${failedNames.join(", ")}: not a text file, or not readable.`);
    }
    const added: Note[] = [];
    let lastId: string | null = null;
    for (const file of files) {
      const name = baseName(file.path);
      const existing = notesRef.current.find(
        (n) => n.filePath === file.path && n.deletedAt === null,
      );
      if (existing) {
        lastId = existing.id;
        if (existing.body === file.text) {
          setDiskText((d) => ({ ...d, [existing.id]: file.text }));
          update(existing.id, { diskHash: hashText(file.text) });
        } else if (existing.diskHash === hashText(existing.body)) {
          // No edits of our own, so simply show the newer text.
          setDiskText((d) => ({ ...d, [existing.id]: file.text }));
          update(existing.id, { body: file.text, diskHash: hashText(file.text) });
        } else if (existing.diskHash !== hashText(file.text)) {
          messages.push(`${name} has changed on disk. Saving (⌘S) will ask before overwriting it.`);
        }
        continue;
      }
      const note: Note = {
        id: crypto.randomUUID(),
        title: name,
        body: file.text,
        updatedAt: Date.now(),
        pinned: false,
        favorite: false,
        deletedAt: null,
        html: null,
        folderId: null,
        kind: "code",
        language: languageForFile(name),
        filePath: file.path,
        diskHash: hashText(file.text),
      };
      added.push(note);
      lastId = note.id;
    }
    if (added.length) {
      setNotes((list) => [...added.reverse(), ...list]);
      setDiskText((d) => ({ ...d, ...Object.fromEntries(added.map((n) => [n.id, n.body])) }));
      for (const note of added) {
        queueSave(note);
        open(note.id);
      }
      setQuery("");
    }
    if (lastId) open(lastId);
    if (messages.length) setNotice(messages.join(" "));
  }

  async function openFiles() {
    if (loadState !== "ready") return;
    setNotice(null);
    try {
      const result = await pickFiles();
      if (result) showFiles(result.files, result.failed);
    } catch (error) {
      console.error("Could not open files:", error);
      setNotice("Could not open the file.");
    }
  }

  // Opens one file chosen in the folder tree.
  async function openPath(path: string) {
    if (loadState !== "ready" || opening.current.has(path)) return;
    opening.current.add(path); // a double click must not open the file twice
    setNotice(null);
    try {
      showFiles([{ path, text: await readText(path) }], []);
    } catch (error) {
      console.error("Could not open file:", path, error);
      setNotice(`Could not open ${baseName(path)}: not a text file, too large, or not readable.`);
    } finally {
      setTimeout(() => opening.current.delete(path), 300);
    }
  }

  // Writes the editor copy to the linked file and remembers what was written.
  async function writeLinked(id: string, path: string, body: string) {
    await writeFile(path, body);
    setDiskText((d) => ({ ...d, [id]: body }));
    update(id, { diskHash: hashText(body) });
    setConflictId(null);
    setNotice(null);
  }

  // ⌘S: never overwrites a file that was changed elsewhere without asking.
  async function saveToFile(id: string, overwrite = false) {
    const note = notesRef.current.find((n) => n.id === id);
    if (!note || note.kind !== "code" || !note.filePath || note.deletedAt !== null) return;
    try {
      if (!overwrite) {
        const disk = await readIfExists(note.filePath);
        if (disk !== null && disk !== note.body && hashText(disk) !== note.diskHash) {
          setConflictId(id);
          return;
        }
      }
      await writeLinked(id, note.filePath, note.body);
    } catch (error) {
      console.error("Could not write file:", error);
      setNotice(
        `Could not save ${baseName(note.filePath)}; the file was not changed. Try Save as…`,
      );
    }
  }

  // Replaces the editor copy with the text now in the file.
  async function reloadFromDisk(id: string) {
    const path = notesRef.current.find((n) => n.id === id)?.filePath;
    if (!path) return;
    try {
      const disk = await readIfExists(path);
      if (disk === null) throw new Error("File no longer exists");
      setDiskText((d) => ({ ...d, [id]: disk }));
      update(id, { body: disk, diskHash: hashText(disk) });
      setConflictId(null);
    } catch (error) {
      console.error("Could not reload the file:", error);
      setNotice(`Could not read ${baseName(path)}.`);
    }
  }

  // Creates notes from Markdown, HTML or text files.
  async function importNotes() {
    if (loadState !== "ready") return;
    setNotice(null);
    try {
      const result = await pickFiles("Import", IMPORT_EXTENSIONS);
      if (!result) return;
      const failed = [...result.failed];
      let skipped = 0;
      for (const file of result.files) {
        try {
          const { skippedImages, ...content } = await importContent(baseName(file.path), file.text);
          skipped += skippedImages;
          const note: Note = {
            ...content,
            id: crypto.randomUUID(),
            updatedAt: Date.now(),
            pinned: false,
            favorite: false,
            deletedAt: null,
            folderId: section === "folders" && currentFolder ? currentFolder.id : null,
            kind: "note",
            language: "plain",
            filePath: null,
            diskHash: null,
          };
          setNotes((list) => [note, ...list]);
          queueSave(note);
          open(note.id);
        } catch (error) {
          console.error("Could not import:", file.path, error);
          failed.push(baseName(file.path));
        }
      }
      setQuery("");
      const messages: string[] = [];
      if (failed.length) messages.push(`Could not import ${failed.join(", ")}.`);
      if (skipped) messages.push(`${skipped} picture(s) outside the file were not imported.`);
      if (messages.length) setNotice(messages.join(" "));
    } catch (error) {
      console.error("Could not import:", error);
      setNotice("Could not import the file.");
    }
  }

  // Asks where to save, writes the file and links the code file to it.
  async function saveAs(id: string) {
    const note = notesRef.current.find((n) => n.id === id);
    if (!note || note.kind !== "code" || note.deletedAt !== null) return;
    setNotice(null);
    try {
      const path = await pickSavePath(
        note.title,
        note.language,
        note.filePath,
        getEditorPrefs().saveFolder,
      );
      if (!path) return;
      await writeLinked(id, path, note.body);
      const name = baseName(path);
      update(id, {
        filePath: path,
        diskHash: hashText(note.body),
        title: note.title.trim() ? note.title : name,
        language: note.language === "plain" ? languageForFile(name) : note.language,
      });
    } catch (error) {
      console.error("Could not save the file:", error);
      setNotice("Could not save the file.");
    }
  }

  async function reveal(id: string) {
    const path = notesRef.current.find((n) => n.id === id)?.filePath;
    if (!path) return;
    try {
      await showInFolder(path);
    } catch (error) {
      console.error("Could not show the file:", error);
      setNotice("Could not show the file in Finder. It may have been moved or deleted.");
    }
  }

  const conflict = notes.find((n) => n.id === conflictId && n.deletedAt === null);

  const browsing = section !== "settings";

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!event.metaKey || event.altKey || event.ctrlKey) return;
      const key = event.key.toLowerCase();
      if (event.shiftKey) {
        if (key === "s" && browsing && selected) {
          event.preventDefault();
          void saveAs(selected.id);
        }
        return;
      }
      if (key === "s") {
        event.preventDefault();
        void saveNow();
        if (browsing && selected) void saveToFile(selected.id);
      } else if (key === "o") {
        if (section !== "code") return;
        event.preventDefault();
        void openFiles();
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
            <div className="folder-tabs" role="group" aria-label="Folders">
              {[{ id: "none", name: "No folder" }, ...folders].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={f.id === folderView || (f.id === "none" && !currentFolder)}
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
            <>
              <button type="button" className="primary" onClick={create}>
                {section === "code" ? "New file" : "New note"}
              </button>
              {section === "code" && (
                <button type="button" onClick={() => void openFiles()} title="Open file (⌘O)">
                  Open file…
                </button>
              )}
              {(section === "all" || section === "folders") && (
                <button type="button" onClick={() => void importNotes()}>
                  Import…
                </button>
              )}
            </>
          )}
        </div>
        {conflict?.filePath && (
          <div className="notice" role="alert">
            <p>
              {baseName(conflict.filePath)} was changed outside this app. Overwriting loses those
              changes; reloading replaces your editor copy.
            </p>
            <button type="button" onClick={() => void saveToFile(conflict.id, true)}>
              Overwrite file
            </button>{" "}
            <button type="button" onClick={() => void reloadFromDisk(conflict.id)}>
              Reload from disk
            </button>{" "}
            <button type="button" onClick={() => setConflictId(null)}>
              Cancel
            </button>
          </div>
        )}
        {notice && (
          <p className="notice" role="alert">
            {notice}{" "}
            <button type="button" onClick={() => setNotice(null)}>
              Dismiss
            </button>
          </p>
        )}
        {section === "code" && (
          <FolderTree onOpenFile={(path) => void openPath(path)} onError={setNotice} />
        )}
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
          fileDirty={
            !selected.filePath
              ? null
              : selected.id in diskText
                ? diskText[selected.id] !== selected.body
                : // After a restart, compare with the fingerprint of the last file save.
                  selected.diskHash === null
                  ? null
                  : selected.diskHash !== hashText(selected.body)
          }
          onSaveAs={(id) => void saveAs(id)}
          onReveal={(id) => void reveal(id)}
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
