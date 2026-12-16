import { getCurrentWindow } from "@tauri-apps/api/window";

export type Theme = "system" | "light" | "dark";

export function loadTheme(): Theme {
  try {
    const value = localStorage.getItem("theme");
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem("theme", theme);
  } catch {
    // The theme still applies for this session.
  }
  // Keeps the macOS title bar in step with the app.
  try {
    getCurrentWindow()
      .setTheme(theme === "system" ? null : theme)
      .catch((error) => console.error("Could not set window theme:", error));
  } catch {
    // Not running inside Tauri.
  }
}
