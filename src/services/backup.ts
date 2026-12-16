import { appDataDir, join } from "@tauri-apps/api/path";
import { open, save } from "@tauri-apps/plugin-dialog";
import {
  exists,
  mkdir,
  readDir,
  readTextFile,
  remove,
  rename,
  stat,
  writeTextFile,
} from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { parseBackup, planRestore, serializeBackup } from "./backupFormat";
import { addRestored, hasUnsavedChanges, loadBackupData, saveNow } from "./notesDb";

const KEEP = 7;
const AUTO_NAME = /^auto-\d{4}-\d{2}-\d{2}\.json$/;
const MAX_BACKUP_BYTES = 500 * 1024 * 1024;

// Sent after a restore, so that the note list reloads.
export const RESTORED_EVENT = "nexonith:restored";

function today() {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

async function backupDir() {
  return join(await appDataDir(), "backups");
}

// Writes what is in the database, after pending changes have reached it.
async function snapshot() {
  await saveNow();
  if (hasUnsavedChanges()) throw new Error("Some changes are not saved yet. Try again.");
  return loadBackupData();
}

// Automatic backups, newest first.
export async function listAutoBackups() {
  const dir = await backupDir();
  if (!(await exists(dir))) return [];
  const names = (await readDir(dir)).map((e) => e.name).filter((n) => AUTO_NAME.test(n));
  names.sort().reverse();
  return Promise.all(
    names.map(async (name) => {
      const path = await join(dir, name);
      return { path, date: name.slice(5, 15) };
    }),
  );
}

async function writeToday() {
  const dir = await backupDir();
  const path = await join(dir, `auto-${today()}.json`);
  // The first backup of a day is kept, so later damage cannot overwrite it.
  if (await exists(path)) return;
  const data = await snapshot();
  // An empty database must never push older backups out.
  if (data.notes.length === 0) return;
  await mkdir(dir, { recursive: true });
  // Written aside and renamed, so a crash never leaves half a backup.
  const temporary = `${path}.tmp`;
  await writeTextFile(temporary, serializeBackup(data));
  await rename(temporary, path);
  for (const old of (await listAutoBackups()).slice(KEEP)) await remove(old.path);
}

let running: Promise<void> | null = null;

export function autoBackup() {
  running ??= writeToday().finally(() => {
    running = null;
  });
  return running;
}

// Saves a backup where the user chooses. False means cancelled.
export async function exportBackup() {
  const path = await save({
    title: "Back up notes",
    defaultPath: `nexonith-backup-${today()}.json`,
    filters: [{ name: "Nexonith backup", extensions: ["json"] }],
  });
  if (!path) return false;
  await writeTextFile(path, serializeBackup(await snapshot()));
  return true;
}

// Asks for a backup file. Null means cancelled.
export async function pickBackup() {
  const picked = await open({
    title: "Restore from backup",
    filters: [{ name: "Nexonith backup", extensions: ["json"] }],
    multiple: false,
    directory: false,
  });
  return typeof picked === "string" ? picked : null;
}

export async function restoreBackup(path: string) {
  if ((await stat(path)).size > MAX_BACKUP_BYTES) throw new Error("That file is too large.");
  const backup = parseBackup(await readTextFile(path));
  const plan = planRestore(await snapshot(), backup, () => crypto.randomUUID());
  try {
    await addRestored(plan);
  } finally {
    window.dispatchEvent(new Event(RESTORED_EVENT));
  }
  return { added: plan.notes.length, copies: plan.copies };
}

export async function showBackups() {
  const [latest] = await listAutoBackups();
  if (latest) await revealItemInDir(latest.path);
}
