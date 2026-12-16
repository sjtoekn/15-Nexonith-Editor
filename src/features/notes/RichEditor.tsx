import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import type { Editor } from "@tiptap/react";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { TableKit } from "@tiptap/extension-table";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useRef, useState } from "react";
import { saveImage } from "../../services/notesDb";
import { openExternal } from "../../services/openLink";
import { IMAGE_TYPES, imageToDataUrl } from "./imageFile";
import { NoteImage } from "./NoteImage";
import type { Note } from "./types";

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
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
  const editorRef = useRef<Editor | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  async function addImage(file: File) {
    setImageError(null);
    try {
      const id = await saveImage(await imageToDataUrl(file));
      editorRef.current
        ?.chain()
        .focus()
        .insertContent({ type: "image", attrs: { imageId: id, alt: "" } })
        .run();
    } catch (error) {
      console.error("Could not add image:", error);
      setImageError(
        error instanceof Error ? error.message : "Could not add the image.",
      );
    }
  }

  const editor = useEditor({
    extensions: [
      // Links are edited here but never followed: clicking one must not
      // navigate the app window away from the editor.
      StarterKit.configure({
        link: {
          openOnClick: false,
          defaultProtocol: "https",
          protocols: ["mailto"],
        },
      }),
      TaskList,
      TaskItem.configure({ nested: true }),
      // Column resizing is left out: it needs inline widths that are not saved cleanly.
      TableKit.configure({ table: { resizable: false } }),
      NoteImage,
    ],
    content: note.html ?? textToHtml(note.body),
    editable: !readOnly,
    editorProps: {
      handleDOMEvents: {
        click: (_view, event) => {
          const link =
            event.target instanceof Element ? event.target.closest("a") : null;
          if (!link) return false;
          event.preventDefault();
          // A plain click edits the text; ⌘+click opens the link.
          if (event.metaKey) void openExternal(link.getAttribute("href"));
          return false;
        },
      },
      handlePaste: (_view, event) => {
        const file = Array.from(event.clipboardData?.files ?? []).find((f) =>
          f.type.startsWith("image/"),
        );
        if (!file) return false;
        void addImage(file);
        return true;
      },
      attributes: {
        class: "rich",
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": "Note content",
      },
    },
    onUpdate: ({ editor: current }) =>
      latest.current({
        // Checklist items add blank lines at the edges; keep previews tidy.
        body: current
          .getText({ blockSeparator: "\n" })
          .replace(/^\n+|\n+$/g, ""),
        html: current.getHTML(),
      }),
  });

  editorRef.current = editor;

  useEffect(() => {
    editor.setEditable(!readOnly);
  }, [editor, readOnly]);

  return (
    <>
      {!readOnly && (
        <FormatBar editor={editor} onImage={(file) => void addImage(file)} />
      )}
      {imageError && (
        <p role="alert" className="format-error">
          {imageError}
        </p>
      )}
      <EditorContent editor={editor} className="rich-wrap" />
    </>
  );
}

function FormatBar({
  editor,
  onImage,
}: {
  editor: Editor;
  onImage: (file: File) => void;
}) {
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
      tasks: e.isActive("taskList"),
      link: e.isActive("link"),
      table: e.isActive("table"),
    }),
  });
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const run = () => editor.chain().focus();
  const items: [string, boolean, () => void][] = [
    ["Bold", active.bold, () => run().toggleBold().run()],
    ["Italic", active.italic, () => run().toggleItalic().run()],
    ["Strike", active.strike, () => run().toggleStrike().run()],
    ["Code", active.code, () => run().toggleCode().run()],
    ["H1", active.h1, () => run().toggleHeading({ level: 1 }).run()],
    ["H2", active.h2, () => run().toggleHeading({ level: 2 }).run()],
    ["H3", active.h3, () => run().toggleHeading({ level: 3 }).run()],
    ["Checklist", active.tasks, () => run().toggleTaskList().run()],
    ["Bullets", active.bullets, () => run().toggleBulletList().run()],
    ["Numbers", active.numbers, () => run().toggleOrderedList().run()],
    ["Quote", active.quote, () => run().toggleBlockquote().run()],
    ["Code block", active.codeBlock, () => run().toggleCodeBlock().run()],
  ];

  const tableItems: [string, () => void][] = [
    ["Row above", () => run().addRowBefore().run()],
    ["Row below", () => run().addRowAfter().run()],
    ["Delete row", () => run().deleteRow().run()],
    ["Column left", () => run().addColumnBefore().run()],
    ["Column right", () => run().addColumnAfter().run()],
    ["Delete column", () => run().deleteColumn().run()],
    ["Header row", () => run().toggleHeaderRow().run()],
    ["Delete table", () => run().deleteTable().run()],
  ];

  function openLink() {
    setUrl((editor.getAttributes("link").href as string | undefined) ?? "");
    setLinkOpen(true);
  }

  function applyLink() {
    const href = normalizeUrl(url);
    setLinkOpen(false);
    if (url.trim() === "") {
      run().extendMarkRange("link").unsetLink().run();
    } else if (href) {
      if (editor.state.selection.empty && !editor.isActive("link")) {
        run()
          .insertContent({
            type: "text",
            text: href,
            marks: [{ type: "link", attrs: { href } }],
          })
          .run();
      } else {
        run().extendMarkRange("link").setLink({ href }).run();
      }
    }
  }

  return (
    <>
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
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() =>
            run().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          Table
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => fileInput.current?.click()}
        >
          Image
        </button>
        <input
          ref={fileInput}
          type="file"
          accept={IMAGE_TYPES}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) onImage(file);
          }}
        />
        <button
          type="button"
          aria-pressed={active.link}
          onMouseDown={(e) => e.preventDefault()}
          onClick={openLink}
        >
          Link
        </button>
      </div>
      {active.table && (
        <div className="format-bar" role="toolbar" aria-label="Table">
          {tableItems.map(([label, action]) => (
            <button
              key={label}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={action}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {linkOpen && (
        <div className="link-edit">
          <input
            autoFocus
            aria-label="Link address"
            placeholder="https://example.com (empty removes the link)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") applyLink();
              if (e.key === "Escape") {
                setLinkOpen(false);
                editor.commands.focus();
              }
            }}
          />
          <button type="button" onClick={applyLink}>
            Apply
          </button>
          <button
            type="button"
            disabled={!normalizeUrl(url)}
            onClick={() => void openExternal(normalizeUrl(url))}
          >
            Open
          </button>
        </div>
      )}
    </>
  );
}

// Only web and mail links are allowed; anything else is rejected.
function normalizeUrl(input: string) {
  const text = input.trim();
  if (!text) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text)
    ? text
    : text.includes("@") && !text.includes("/")
      ? `mailto:${text}`
      : `https://${text}`;
  try {
    const parsed = new URL(withScheme);
    return ["http:", "https:", "mailto:"].includes(parsed.protocol)
      ? withScheme
      : null;
  } catch {
    return null;
  }
}
