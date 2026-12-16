const groups: [string, [string, string][]][] = [
  [
    "General",
    [
      ["⌘,", "Open Settings"],
      ["⌘B", "Show or hide sidebar (bold inside a note)"],
      ["⌘=  ⌘−  ⌘0", "Larger, smaller, default text size"],
    ],
  ],
  [
    "Notes and files",
    [
      ["⌘N", "New note, or new file in Code"],
      ["⌘O", "Open file (Code)"],
      ["⌘S", "Save now; also writes a linked code file"],
      ["⇧⌘S", "Save as (code files)"],
      ["⌘W", "Close tab"],
      ["⌘F", "Search notes"],
    ],
  ],
  [
    "Writing",
    [
      ["⌘B  ⌘I  ⌘U", "Bold, italic, underline (notes)"],
      ["⌘Z  ⇧⌘Z", "Undo, redo"],
      ["⌘+click", "Open a link"],
    ],
  ],
  [
    "Code files",
    [
      ["⌘F", "Find and replace"],
      ["⌘G  ⇧⌘G", "Next, previous match"],
      ["⌥⌘G", "Go to line"],
      ["Tab  ⇧Tab", "Indent, outdent"],
      ["⇧⌥M", "Let Tab move focus instead of indenting"],
    ],
  ],
];

export function ShortcutList() {
  return (
    <section>
      <h2>Keyboard shortcuts</h2>
      <table className="shortcuts">
        {groups.map(([title, rows]) => (
          <tbody key={title}>
            <tr>
              <th colSpan={2} scope="colgroup">
                {title}
              </th>
            </tr>
            {rows.map(([keys, action]) => (
              <tr key={keys + action}>
                <td>
                  <kbd>{keys}</kbd>
                </td>
                <td>{action}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </section>
  );
}
