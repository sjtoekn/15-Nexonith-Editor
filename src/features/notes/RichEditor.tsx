import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef } from "react";
import type { Note } from "./types";

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Plain-text notes open as one paragraph per line; nothing is saved until an edit.
function textToHtml(text: string) {
  return text
    .split("\n")
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
}

type Props = {
  note: Note;
  readOnly: boolean;
  onChange: (change: Partial<Note>) => void;
};

export function RichEditor({ note, readOnly, onChange }: Props) {
  const latest = useRef(onChange);
  latest.current = onChange;

  const editor = useEditor({
    // Links are not part of this step.
    extensions: [StarterKit.configure({ link: false })],
    content: note.html ?? textToHtml(note.body),
    editable: !readOnly,
    editorProps: {
      attributes: {
        class: "rich",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Note content",
      },
    },
    onUpdate: ({ editor: current }) =>
      latest.current({
        body: current.getText({ blockSeparator: "\n" }),
        html: current.getHTML(),
      }),
  });

  useEffect(() => {
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  return (
    <>
      {!readOnly && <FormatBar editor={editor} />}
      <EditorContent editor={editor} className="rich-wrap" />
    </>
  );
}

function FormatBar({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      strike: e.isActive("strike"),
      code: e.isActive("code"),
      h1: e.isActive("heading", { level: 1 }),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      bullets: e.isActive("bulletList"),
      numbers: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      codeBlock: e.isActive("codeBlock"),
    }),
  });
  const run = () => editor.chain().focus();
  const items: [string, boolean, () => void][] = [
    ["Bold", active.bold, () => run().toggleBold().run()],
    ["Italic", active.italic, () => run().toggleItalic().run()],
    ["Strike", active.strike, () => run().toggleStrike().run()],
    ["Code", active.code, () => run().toggleCode().run()],
    ["H1", active.h1, () => run().toggleHeading({ level: 1 }).run()],
    ["H2", active.h2, () => run().toggleHeading({ level: 2 }).run()],
    ["H3", active.h3, () => run().toggleHeading({ level: 3 }).run()],
    ["Bullets", active.bullets, () => run().toggleBulletList().run()],
    ["Numbers", active.numbers, () => run().toggleOrderedList().run()],
    ["Quote", active.quote, () => run().toggleBlockquote().run()],
    ["Code block", active.codeBlock, () => run().toggleCodeBlock().run()],
  ];

  return (
    <div className="format-bar" role="toolbar" aria-label="Formatting">
      {items.map(([label, pressed, action]) => (
        <button
          key={label}
          type="button"
          aria-pressed={pressed}
          // Keep the text selection while clicking a button.
          onMouseDown={(e) => e.preventDefault()}
          onClick={action}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
