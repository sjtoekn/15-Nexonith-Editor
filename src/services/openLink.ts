import { openUrl } from "@tauri-apps/plugin-opener";

// Opens a web or mail link in the system's default app. Anything else is ignored.
export async function openExternal(href: string | null) {
  if (!href) return;
  try {
    const url = new URL(href);
    if (!["http:", "https:", "mailto:"].includes(url.protocol)) return;
    await openUrl(url.href);
  } catch (error) {
    console.error("Could not open link:", error);
  }
}
