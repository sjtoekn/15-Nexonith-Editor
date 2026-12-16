import Image from "@tiptap/extension-image";
import { loadImage } from "../../services/notesDb";

// An image node that stores only an id in the note. Pictures pasted from the
// web (an <img> without an id) are ignored.
export const NoteImage = Image.extend({
  addAttributes() {
    return {
      imageId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-image-id"),
        renderHTML: (attributes) =>
          attributes.imageId ? { "data-image-id": attributes.imageId } : {},
      },
      alt: { default: null },
    };
  },

  // Exported markdown points at "image:<id>"; the export step swaps in the picture data.
  renderMarkdown(node) {
    const id = node.attrs?.imageId as string | null;
    if (!id) return "";
    return `![${(node.attrs?.alt as string | null) ?? ""}](image:${id})`;
  },

  // Import writes pictures as "image:<id>", the same form export uses internally.
  parseMarkdown(token, helpers) {
    const href = String(token.href ?? "");
    return helpers.createNode("image", {
      imageId: href.startsWith("image:") ? href.slice(6) : null,
      alt: token.text ?? "",
    });
  },

  parseHTML() {
    return [{ tag: "img[data-image-id]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["img", HTMLAttributes];
  },

  addNodeView() {
    return ({ node }) => {
      const img = document.createElement("img");
      const id = node.attrs.imageId as string | null;
      img.alt = (node.attrs.alt as string | null) ?? "";
      if (id) {
        img.dataset.imageId = id;
        loadImage(id)
          .then((url) => {
            if (url) img.src = url;
            else img.alt = "Image not found";
          })
          .catch(() => {
            img.alt = "Image could not be loaded";
          });
      }
      return { dom: img };
    };
  },
});
