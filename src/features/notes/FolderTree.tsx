import { useEffect, useState } from "react";
import { baseName, listFolder, pickFolder, type Entry } from "../../services/files";

const KEY = "openFolder";

function savedFolder() {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

type Props = { onOpenFile: (path: string) => void; onError: (message: string) => void };

export function FolderTree({ onOpenFile, onError }: Props) {
  const [root, setRoot] = useState(savedFolder);
  // Changing this re-reads the tree from disk.
  const [version, setVersion] = useState(0);

  function remember(path: string | null) {
    setRoot(path);
    try {
      if (path) localStorage.setItem(KEY, path);
      else localStorage.removeItem(KEY);
    } catch {
      // The folder is just not remembered next time.
    }
  }

  async function choose() {
    try {
      const path = await pickFolder();
      if (path) {
        remember(path);
        setVersion((v) => v + 1);
      }
    } catch (error) {
      console.error("Could not open folder:", error);
      onError("Could not open the folder.");
    }
  }

  return (
    <div className="tree">
      <div className="tree-tools">
        <button type="button" onClick={() => void choose()}>
          Open folder…
        </button>
        {root && (
          <>
            <button type="button" onClick={() => setVersion((v) => v + 1)}>
              Refresh
            </button>
            <button type="button" onClick={() => remember(null)}>
              Close folder
            </button>
          </>
        )}
      </div>
      {root && (
        <>
          <strong title={root}>{baseName(root)}</strong>
          <Level key={`${root}:${version}`} path={root} onOpenFile={onOpenFile} />
        </>
      )}
    </div>
  );
}

// The contents of one folder, read when it is first shown.
function Level({ path, onOpenFile }: { path: string; onOpenFile: (path: string) => void }) {
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  useEffect(() => {
    let current = true;
    listFolder(path)
      .then((found) => current && setEntries(found))
      .catch((error) => {
        console.error("Could not read folder:", path, error);
        if (current) setFailed(true);
      });
    return () => {
      current = false;
    };
  }, [path]);

  if (failed) return <p role="alert">Could not read this folder. Try Open folder… again.</p>;
  if (!entries) return <p>Loading…</p>;
  if (!entries.length) return <p>Empty folder</p>;

  function toggle(folder: string) {
    setExpanded((set) => {
      const next = new Set(set);
      if (!next.delete(folder)) next.add(folder);
      return next;
    });
  }

  return (
    <ul>
      {entries.map((e) => (
        <li key={e.path}>
          <button
            type="button"
            aria-expanded={e.isFolder ? expanded.has(e.path) : undefined}
            onClick={() => (e.isFolder ? toggle(e.path) : onOpenFile(e.path))}
          >
            {e.isFolder ? (expanded.has(e.path) ? "▾ " : "▸ ") : ""}
            {e.name}
          </button>
          {e.isFolder && expanded.has(e.path) && (
            <Level path={e.path} onOpenFile={onOpenFile} />
          )}
        </li>
      ))}
    </ul>
  );
}
