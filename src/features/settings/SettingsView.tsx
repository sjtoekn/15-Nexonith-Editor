import { useState } from "react";
import { BackupSettings } from "./BackupSettings";
import { EditorSettings } from "./EditorSettings";
import { ShortcutList } from "./ShortcutList";
import { applyTheme, loadTheme, type Theme } from "../../services/theme";

const options: [Theme, string][] = [
  ["system", "System"],
  ["light", "Light"],
  ["dark", "Dark"],
];

export function SettingsView() {
  const [theme, setTheme] = useState(loadTheme);

  return (
    <div className="settings">
      <fieldset>
        <legend>Theme</legend>
        {options.map(([value, label]) => (
          <label key={value}>
            <input
              type="radio"
              name="theme"
              checked={theme === value}
              onChange={() => {
                setTheme(value);
                applyTheme(value);
              }}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <EditorSettings />
      <BackupSettings />
      <ShortcutList />
    </div>
  );
}
