import { useEffect, useState } from "react";
import {
  autoBackup,
  exportBackup,
  listAutoBackups,
  pickBackup,
  restoreBackup,
  showBackups,
} from "../../services/backup";

type Entry = { path: string; date: string };

export function BackupSettings() {
  const [list, setList] = useState<Entry[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // Waits for a backup that may still be running, then lists what exists.
    autoBackup()
      .catch((error) => {
        console.error("Automatic backup failed:", error);
        setMessage("The automatic backup failed. Use Back up now to save a copy.");
      })
      .then(listAutoBackups)
      .then(setList)
      .catch((error) => console.error("Could not list backups:", error));
  }, []);

  async function run(job: () => Promise<string | null>, failure: string) {
    setBusy(true);
    setMessage(null);
    try {
      setMessage(await job());
    } catch (error) {
      console.error(failure, error);
      setMessage(error instanceof Error ? `${failure} ${error.message}` : failure);
    } finally {
      setBusy(false);
    }
  }

  function restore(path: string) {
    return run(async () => {
      const { added, copies } = await restoreBackup(path);
      if (!added) return "Nothing to restore: everything in this backup is already here.";
      const extra = copies ? ` ${copies} of them are marked "(restored)".` : "";
      return `Restored ${added} ${added === 1 ? "item" : "items"}.${extra}`;
    }, "Could not restore.");
  }

  async function restoreFromFile() {
    try {
      const path = await pickBackup();
      if (path) await restore(path);
    } catch (error) {
      console.error("Could not open the backup:", error);
      setMessage("Could not open the backup.");
    }
  }

  return (
    <section>
      <h2>Backup and restore</h2>
      <p>
        A backup of your notes is made once a day, and the last 7 are kept. Restoring only adds
        what is missing or different; it never overwrites or deletes a note.
      </p>
      <p>
        Backups on this Mac do not protect against a lost or broken disk. Keep a copy elsewhere too.
        Files linked from the Code section are not included, only the app's copy of their text.
      </p>
      <div className="backup-actions">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void run(
              async () => ((await exportBackup()) ? "Backup saved." : null),
              "Could not save the backup.",
            )
          }
        >
          Back up now…
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void restoreFromFile()}
        >
          Restore from file…
        </button>
        {list.length > 0 && (
          <button
            type="button"
            onClick={() =>
              void run(async () => {
                await showBackups();
                return null;
              }, "Could not show the backups.")
            }
          >
            Show in Finder
          </button>
        )}
      </div>
      {message && (
        <p className="notice" role="status">
          {message}
        </p>
      )}
      <ul className="backup-list">
        {list.map((entry) => (
          <li key={entry.path}>
            <span>{entry.date}</span>
            <button type="button" disabled={busy} onClick={() => void restore(entry.path)}>
              Restore
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
