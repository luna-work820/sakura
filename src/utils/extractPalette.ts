export interface DiffusedPalette {
  /** Base airy pastel color that blends seamlessly with the dissolving image edge */
  base: string;
  /** Deeper bottom-edge base to keep depth without turning plain white */
  baseEnd: string;
  /** Three overlapping diffused color orbs sampled directly from the artwork */
  orbA: string;
  orbB: string;
  orbC: string;
}

const paletteCache = new Map<string, DiffusedPalette>();

interface RgbTuple {
  r: number;
  g: number;
  b: number;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h / 6, s, l];
}

function hslToCss(h: number, s: number, l: number, alpha?: number): string {
  const hue = Math.round(((h % 1) + 1) % 1 * 360);
  const sat = Math.round(Math.min(100, Math.max(0, s * 100)));
  const light = Math.round(Math.min(100, Math.max(0, l * 100)));
  if (alpha !== undefined) {
    return `hsla(${hue}, ${sat}%, ${light}%, ${alpha})`;
  }
  return `hsl(${hue}, ${sat}%, ${light}%)`;
}

function averageRgb(pixels: RgbTuple[]): RgbTuple | null {
  if (pixels.length === 0) return null;
  let r = 0;
  let g = 0;
  let b = 0;
  for (let i = 0; i < pixels.length; i++) {
    r += pixels[i].r;
    g += pixels[i].g;
    b += pixels[i].b;
  }
  return {
    r: r / pixels.length,
    g: g / pixels.length,
    b: b / pixels.length,
  };
}

function toDiffusedColor(rgb: RgbTuple, minL: number, maxL: number, satScale: number, alpha?: number): string {
  const [h, s, l] = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const clampedL = Math.min(maxL, Math.max(minL, l * 0.55 + (minL + maxL) * 0.225));
  const boostedS = Math.min(0.76, Math.max(0.24, s * satScale));
  return hslToCss(h, boostedS, clampedL, alpha);
}

/**
 * Extracts a luminous diffused mesh palette straight from the artwork image.
 * Focuses on the lower transition band so the fade from artwork to color feels seamless.
 */
export function extractDiffusedPaletteFromImage(
  imageUrl: string,
  fallback: DiffusedPalette
): Promise<DiffusedPalette> {
  if (!imageUrl || imageUrl.startsWith('data:') === false && !imageUrl.startsWith('/')) {
    return Promise.resolve(fallback);
  }
  const cached = paletteCache.get(imageUrl);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.decoding = 'async';

    img.onload = () => {
      try {
        const size = 36;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(fallback);
          return;
        }
        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);

        const bottomLeft: RgbTuple[] = [];
        const bottomRight: RgbTuple[] = [];
        const midBand: RgbTuple[] = [];
        const allVibrant: Array<{ rgb: RgbTuple; sat: number }> = [];

        for (let y = 0; y < size; y++) {
          for (let x = 0; x < size; x++) {
            const idx = (y * size + x) * 4;
            const a = data[idx + 3];
            if (a < 200) continue;
            const rgb = { r: data[idx], g: data[idx + 1], b: data[idx + 2] };
            const [, sat, lum] = rgbToHsl(rgb.r, rgb.g, rgb.b);
            // Skip near-black ink lines and pure white paper background
            if (lum < 0.14 || lum > 0.96) continue;

            if (y >= size * 0.56) {
              if (x < size * 0.5) bottomLeft.push(rgb);
              else bottomRight.push(rgb);
            }
            if (y >= size * 0.34 && y < size * 0.72) {
              midBand.push(rgb);
            }
            if (sat >= 0.18 && lum >= 0.22 && lum <= 0.88) {
              allVibrant.push({ rgb, sat });
            }
          }
        }

        // Pick a rich accent hue from the most colorful pixels
        allVibrant.sort((a, b) => b.sat - a.sat);
        const topVibrant = allVibrant.slice(0, Math.max(8, Math.floor(allVibrant.length * 0.25))).map((p) => p.rgb);

        const avgBase = averageRgb([...bottomLeft, ...bottomRight]) || averageRgb(midBand);
        const avgA = averageRgb(bottomLeft) || avgBase;
        const avgB = averageRgb(bottomRight) || avgBase;
        const avgC = averageRgb(topVibrant) || averageRgb(midBand) || avgBase;

        if (!avgBase || !avgA || !avgB || !avgC) {
          resolve(fallback);
          return;
        }

        const [baseH, baseS] = rgbToHsl(avgBase.r, avgBase.g, avgBase.b);
        const palette: DiffusedPalette = {
          base: hslToCss(baseH, Math.min(0.38, Math.max(0.18, baseS * 0.78)), 0.68),
          baseEnd: hslToCss(baseH + 0.03, Math.min(0.42, Math.max(0.22, baseS * 0.86)), 0.60),
          orbA: toDiffusedColor(avgA, 0.70, 0.82, 0.98, 0.72),
          orbB: toDiffusedColor(avgB, 0.66, 0.78, 1.04, 0.66),
          orbC: toDiffusedColor(avgC, 0.72, 0.86, 1.08, 0.60),
        };

        paletteCache.set(imageUrl, palette);
        resolve(palette);
      } catch {
        resolve(fallback);
      }
    };

    img.onerror = () => resolve(fallback);
    img.src = imageUrl;
  });
}
