import type { ReferenceImageData } from "./types";

/** The longest edge a Reference Image is sent at. */
export const maxImageEdge = 1568;

/** The size an image is shrunk to so its long edge is at most `maxEdge`. Smaller images keep their size. */
export function shrunkSize(width: number, height: number, maxEdge = maxImageEdge): { width: number; height: number } {
  const longEdge = Math.max(width, height);
  if (longEdge <= maxEdge) return { width, height };
  const scale = maxEdge / longEdge;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** A shrunk photo: as a data URL to show and store, and as base64 to send to the AI. */
export type ShrunkImage = { dataUrl: string; image: ReferenceImageData };

/**
 * Shrinks a photo in the browser to at most 1568 px on its long edge and
 * re-encodes it as JPEG, so it uploads quickly on mobile data.
 */
export async function shrinkImage(file: Blob, quality = 0.85): Promise<ShrunkImage> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    const { width, height } = shrunkSize(bitmap.width, bitmap.height);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser can't resize images.");
    // JPEG has no transparency: paint white under any transparent pixels.
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    context.drawImage(bitmap, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", quality);
    return { dataUrl, image: { mimeType: "image/jpeg", base64: dataUrl.slice(dataUrl.indexOf(",") + 1) } };
  } finally {
    bitmap.close();
  }
}
