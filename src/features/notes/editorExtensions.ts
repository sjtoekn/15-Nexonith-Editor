import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import { Markdown } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { NoteImage } from "./NoteImage";

// Shared by the note editor and by import, so both understand the same content.
export const editorExtensions = [
  // Links are edited here but never followed: clicking one must not
  // navigate the app window away from the editor.
  StarterKit.configure({
    link: { openOnClick: false, defaultProtocol: "https", protocols: ["mailto"] },
  }),
  TaskList,
  TaskItem.configure({ nested: true }),
  // Column resizing is left out: it needs inline widths that are not saved cleanly.
  TableKit.configure({ table: { resizable: false } }),
  NoteImage,
  Markdown,
];
