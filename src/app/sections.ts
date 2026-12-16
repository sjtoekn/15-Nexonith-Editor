export const sections = [
  { id: "all", label: "All Notes", empty: "Your notes will appear here." },
  { id: "recent", label: "Recent", empty: "Notes you open will appear here." },
  { id: "favorites", label: "Favorites", empty: "Notes you mark as favorite will appear here." },
  { id: "pinned", label: "Pinned", empty: "Notes you pin will appear here." },
  { id: "folders", label: "Folders", empty: "Your folders will appear here." },
  { id: "code", label: "Code", empty: "Your code files will appear here." },
  { id: "trash", label: "Trash", empty: "Deleted notes will appear here." },
  { id: "settings", label: "Settings", empty: "Settings are not available yet." },
] as const;

export type SectionId = (typeof sections)[number]["id"];
