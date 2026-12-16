import { Editor } from "@tiptap/react";
import { saveImage } from "../../services/notesDb";
import { editorExtensions } from "./editorExtensions";

export const IMPORT_EXTENSIONS = ["md", "markdown", "html", "htm", "txt"];

const DATA_IMAGE = /^data:image\/(png|jpeg|webp|gif);base64,/;

export type Imported = { title: string; body: string; html: string | null; skippedImages: number };

// Turns the text of a Markdown, HTML or plain text file into note content.
export async function importContent(name: string, text: string): Promise<Imported> {
  const ext = name.split(".").pop()!.toLowerCase();
  let title = name.replace(/\.[^.]+$/, "");
  let skippedImages = 0;
  if (ext === "txt") return { title, body: text, html: null, skippedImages };

  const isHtml = ext === "html" || ext === "htm";
  let source = text;
  if (isHtml) {
    const doc = new DOMParser().parseFromString(text, "text/html");
    const heading = doc.body.firstElementChild;
    if (heading?.tagName === "H1") {
      title = heading.textContent?.trim() || title;
      heading.remove();
    }
    for (const img of doc.querySelectorAll("img")) {
      const src = img.getAttribute("src") ?? "";
      img.removeAttribute("data-image-id");
      if (DATA_IMAGE.test(src)) {
        img.setAttribute("data-image-id", await saveImage(src));
      } else {
        img.remove();
        skippedImages++;
      }
    }
    source = doc.body.innerHTML;
  } else {
    const heading = source.match(/^\s*# +(.+)\r?\n?/);
    if (heading) {
      title = heading[1].trim();
      source = source.slice(heading[0].length);
    }
    const pictures = [...source.matchAll(/!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g)];
    for (const [whole, alt, src] of pictures) {
      if (DATA_IMAGE.test(src)) {
        const id = await saveImage(src);
        source = source.replace(whole, () => `![${alt}](image:${id})`);
      } else {
        // Keep the address as a link: pictures outside the file are not loaded.
        source = source.replace(whole, () => `[${alt || "image"}](${src})`);
        skippedImages++;
      }
    }
  }

  const editor = new Editor({
    element: null,
    extensions: editorExtensions,
    content: source,
    contentType: isHtml ? "html" : "markdown",
  });
  try {
    return {
      title,
      body: editor.getText({ blockSeparator: "\n" }).replace(/^\n+|\n+$/g, ""),
      html: editor.getHTML(),
      skippedImages,
    };
  } finally {
    editor.destroy();
  }
}
