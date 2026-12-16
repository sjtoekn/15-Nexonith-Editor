export type Note = {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
  pinned: boolean;
  favorite: boolean;
  deletedAt: number | null;
  folderId: string | null;
  // Rich-text HTML; null for notes that have only ever been plain text.
  html: string | null;
  // "code" notes are edited in the code editor; their text is in `body`.
  kind: "note" | "code";
  language: string;
  // The file on disk this code file is linked to, if any.
  filePath: string | null;
  // Fingerprint of the file text last read or written, to detect changes made elsewhere.
  diskHash: string | null;
};

export type Folder = { id: string; name: string };
