import { save } from "@tauri-apps/plugin-dialog";
import { writeTextFile } from "@tauri-apps/plugin-fs";
import { loadImage } from "./notesDb";

export type ExportContent = {
  title: string;
  markdown: string;
  html: string;
  text: string;
};

const formats = [
  { name: "Markdown", extensions: ["md"] },
  { name: "HTML", extensions: ["html"] },
  { name: "Plain text", extensions: ["txt"] },
];

function escapeHtml(text: string) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function fileName(title: string) {
  const clean = title
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return clean || "Untitled";
}

async function markdownWithImages(markdown: string) {
  const ids = [...new Set([...markdown.matchAll(/\(image:([\w-]+)\)/g)].map((m) => m[1]))];
  let result = markdown;
  for (const id of ids) {
    const data = await loadImage(id);
    result = result.split(`(image:${id})`).join(data ? `(${data})` : "()");
  }
  return result;
}

async function htmlDocument(title: string, body: string) {
  const doc = new DOMParser().parseFromString(body, "text/html");
  for (const img of doc.querySelectorAll("img[data-image-id]")) {
    const data = await loadImage(img.getAttribute("data-image-id") ?? "");
    if (data) img.setAttribute("src", data);
    img.removeAttribute("data-image-id");
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeHtml(title || "Untitled")}</title>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:46rem;margin:2rem auto;padding:0 1rem}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:4px 8px}pre,code{background:#f2f2f2}pre{padding:8px;overflow:auto}blockquote{border-left:3px solid #bbb;margin-left:0;padding-left:1rem;color:#555}</style>
</head>
<body>
<h1>${escapeHtml(title || "Untitled")}</h1>
${doc.body.innerHTML}
</body>
</html>
`;
}

// Asks where to save, then writes the note in the format of the chosen extension.
// Returns false when the person cancels the dialog.
export async function exportNote(content: ExportContent) {
  const base = fileName(content.title);
  const path = await save({
    title: "Export note",
    defaultPath: `${base}.md`,
    filters: formats,
  });
  if (!path) return false;

  const lower = path.toLowerCase();
  let data: string;
  if (lower.endsWith(".html") || lower.endsWith(".htm")) {
    data = await htmlDocument(content.title, content.html);
  } else if (lower.endsWith(".txt")) {
    data = `${content.title ? `${content.title}\n\n` : ""}${content.text}\n`;
  } else {
    const heading = content.title ? `# ${content.title}\n\n` : "";
    data = `${heading}${await markdownWithImages(content.markdown)}\n`;
  }
  await writeTextFile(path, data);
  return true;
}
