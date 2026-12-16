import { ask } from "@tauri-apps/plugin-dialog";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { hasUnsavedChanges, saveNow } from "./notesDb";

// Before the window closes: finish writing pending changes. If they still can't
// be saved, ask before quitting so nothing is lost by accident.
export function installCloseGuard() {
  try {
    const win = getCurrentWindow();
    void win
      .onCloseRequested(async (event) => {
        if (!hasUnsavedChanges()) return;
        await saveNow();
        if (!hasUnsavedChanges()) return;
        event.preventDefault();
        const quit = await ask(
          "Some changes could not be saved. If you quit now they will be lost.",
          {
            title: "Unsaved changes",
            kind: "warning",
            okLabel: "Quit anyway",
            cancelLabel: "Stay",
          },
        );
        if (quit) await win.destroy();
      })
      .catch((error) => console.error("Could not install the close guard:", error));
  } catch {
    // Not running inside Tauri.
  }
}
