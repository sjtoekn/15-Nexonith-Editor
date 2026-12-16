import { useState } from "react";
import {
  FONT_SIZES,
  LINE_HEIGHTS,
  setEditorPrefs,
  useEditorPrefs,
  type Indent,
  type NoteFont,
} from "../../services/editorPrefs";
import { pickFolder } from "../../services/files";

export function EditorSettings() {
  const prefs = useEditorPrefs();
  const [error, setError] = useState<string | null>(null);

  async function chooseFolder() {
    setError(null);
    try {
      const folder = await pickFolder();
      if (folder) setEditorPrefs({ saveFolder: folder });
    } catch (reason) {
      console.error("Could not choose a folder:", reason);
      setError("Could not choose the folder.");
    }
  }

  return (
    <section>
      <h2>Editor</h2>
      <fieldset>
        <legend>Text</legend>
        <label>
          Size
          <select
            value={prefs.fontSize}
            onChange={(e) => setEditorPrefs({ fontSize: Number(e.target.value) })}
          >
            {FONT_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <label>
          Line spacing
          <select
            value={prefs.lineHeight}
            onChange={(e) => setEditorPrefs({ lineHeight: Number(e.target.value) })}
          >
            {LINE_HEIGHTS.map((height) => (
              <option key={height} value={height}>
                {height}
              </option>
            ))}
          </select>
        </label>
        <label>
          Note font
          <select
            value={prefs.noteFont}
            onChange={(e) => setEditorPrefs({ noteFont: e.target.value as NoteFont })}
          >
            <option value="system">System</option>
            <option value="serif">Serif</option>
            <option value="mono">Monospace</option>
          </select>
        </label>
      </fieldset>
      <fieldset>
        <legend>Code files</legend>
        <label>
          Indentation
          <select
            value={prefs.indent}
            onChange={(e) => setEditorPrefs({ indent: e.target.value as Indent })}
          >
            <option value="2">Spaces: 2</option>
            <option value="4">Spaces: 4</option>
            <option value="tab">Tabs</option>
          </select>
        </label>
        <label>
          <input
            type="checkbox"
            checked={prefs.wrap}
            onChange={(e) => setEditorPrefs({ wrap: e.target.checked })}
          />
          Wrap long lines
        </label>
      </fieldset>
      <p className="save-folder">
        "Save as" starts in: {prefs.saveFolder ?? "the system's choice"}
      </p>
      <div className="backup-actions">
        <button type="button" onClick={() => void chooseFolder()}>
          Choose folder…
        </button>
        {prefs.saveFolder && (
          <button type="button" onClick={() => setEditorPrefs({ saveFolder: null })}>
            Clear
          </button>
        )}
      </div>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
