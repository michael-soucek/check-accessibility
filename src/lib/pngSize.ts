// Width and height of a PNG, from its header (bytes 16-23 of the IHDR chunk).
// The report puts them on each screenshot's <img>, so the browser reserves the
// space before the image loads and the text below doesn't jump down.

const SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export type ImageSize = { width: number; height: number };

export function pngSize(head: Uint8Array): ImageSize | null {
  if (head.length < 24 || SIGNATURE.some((b, i) => head[i] !== b)) return null;
  if (String.fromCharCode(...head.slice(12, 16)) !== "IHDR") return null;
  const v = new DataView(head.buffer, head.byteOffset, head.byteLength);
  const width = v.getUint32(16);
  const height = v.getUint32(20);
  return width > 0 && height > 0 ? { width, height } : null;
}
