// Shrinks a photo in the browser before upload, so phone pictures (often 4 to 8 MB) become a few hundred KB.
export const MAX_SIDE = 1600;

/** The size an image of width x height should be scaled to so its longer side is at most MAX_SIDE. Never enlarges. */
export function fitWithin(width, height, max = MAX_SIDE) {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

/** Returns a WebP (or JPEG where WebP is not supported) Blob. */
export async function shrinkImage(file) {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const { width, height } = fitWithin(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const toBlob = (type, q) => new Promise((res) => canvas.toBlob(res, type, q));
  const webp = await toBlob("image/webp", 0.85);
  if (webp && webp.type === "image/webp") return webp;
  return toBlob("image/jpeg", 0.88);
}
