const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];
const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const MAX_GIF_BYTES = 3 * 1024 * 1024;
const MAX_SMALL_BYTES = 1_500_000;
const MAX_SIDE = 1600;

export const IMAGE_TYPES = TYPES.join(",");

function readAsDataUrl(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Could not read the image."));
    reader.readAsDataURL(file);
  });
}

// Checks an image file and shrinks big pictures so notes stay light.
export async function imageToDataUrl(file: File) {
  if (!TYPES.includes(file.type)) {
    throw new Error("Only PNG, JPEG, WebP and GIF images can be added.");
  }
  if (file.size > MAX_INPUT_BYTES)
    throw new Error("That image is larger than 20 MB.");
  if (file.type === "image/gif") {
    if (file.size > MAX_GIF_BYTES)
      throw new Error("GIF images must be under 3 MB.");
    return readAsDataUrl(file);
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= MAX_SMALL_BYTES) return readAsDataUrl(file);

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not process the image.");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL(
      file.type === "image/jpeg" ? "image/jpeg" : "image/png",
      0.85,
    );
  } finally {
    bitmap.close();
  }
}
