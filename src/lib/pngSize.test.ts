import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { pngSize } from "./pngSize";

// A real 3×2 PNG, built by hand: signature, IHDR, one IDAT, IEND.
function png(width: number, height: number) {
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    return Buffer.concat([len, Buffer.from(type), data, Buffer.alloc(4)]); // CRC isn't read
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const raw = Buffer.alloc((width * 3 + 1) * height);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

describe("pngSize", () => {
  it("reads width and height from the header", () => {
    expect(pngSize(png(3, 2))).toEqual({ width: 3, height: 2 });
    expect(pngSize(png(1280, 800).subarray(0, 24))).toEqual({ width: 1280, height: 800 });
  });

  it("reads our own icon", () => {
    expect(pngSize(readFileSync("src/app/apple-icon.png"))).toEqual({ width: 180, height: 180 });
  });

  it("refuses anything that isn't a PNG", () => {
    expect(pngSize(Buffer.from("GIF89a................................"))).toBeNull();
    expect(pngSize(png(3, 2).subarray(0, 20))).toBeNull();
  });
});
