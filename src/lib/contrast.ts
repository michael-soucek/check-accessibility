// Colour-contrast maths from WCAG 2.x (success criterion 1.4.3).
//
// WCAG defines contrast as (L1 + 0.05) / (L2 + 0.05), where L1 is the
// relative luminance of the lighter colour and L2 of the darker one.
// The result runs from 1:1 (identical colours) to 21:1 (black on white).
// Normal text needs 4.5:1, large text (24px, or 18.66px bold) needs 3:1.

export type RGB = { r: number; g: number; b: number };

export function parseHex(hex: string): RGB {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(h)) throw new Error(`Not a hex colour: ${hex}`);
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

export function toHex({ r, g, b }: RGB): string {
  return "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
}

// "Relative luminance": how bright a colour looks to the human eye.
// Each channel is converted from sRGB to linear light, then weighted,
// because our eyes are most sensitive to green and least to blue.
export function luminance({ r, g, b }: RGB): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function contrastRatio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

// Suggest the closest text colour that passes, keeping the same hue.
// We mix the original colour step by step towards black (on a light
// background) or white (on a dark one) and stop at the first mix that
// reaches the target ratio. Small steps = the smallest visible change.
export function suggestForeground(fgHex: string, bgHex: string, target: number): string | null {
  const fg = parseHex(fgHex);
  const bg = parseHex(bgHex);
  const towards: RGB =
    contrastRatio({ r: 0, g: 0, b: 0 }, bg) >= contrastRatio({ r: 255, g: 255, b: 255 }, bg)
      ? { r: 0, g: 0, b: 0 }
      : { r: 255, g: 255, b: 255 };

  for (let step = 0; step <= 100; step++) {
    const t = step / 100;
    const mixed: RGB = {
      r: fg.r + (towards.r - fg.r) * t,
      g: fg.g + (towards.g - fg.g) * t,
      b: fg.b + (towards.b - fg.b) * t,
    };
    const rounded = parseHex(toHex(mixed)); // compare what will actually be written in CSS
    if (contrastRatio(rounded, bg) >= target) return toHex(rounded);
  }
  return null; // can't reach the target against this background; change the background instead
}
