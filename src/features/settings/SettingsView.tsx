import { useState } from "react";
import { BackupSettings } from "./BackupSettings";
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
      <BackupSettings />
      <h2>Keyboard shortcuts</h2>
      <p>⌘N New note</p>
      <p>⌘W Close tab</p>
      <p>⌘F Search notes (find and replace while editing a code file)</p>
      <p>⌘G Next match, ⇧⌘G previous match (code files)</p>
      <p>⌥G Go to line (code files)</p>
      <p>⌘B Show or hide sidebar</p>
    </div>
  );
}
