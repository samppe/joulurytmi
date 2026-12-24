/** Draws text with the pixel font: a colored letter with a dark outline. */
import { GLYPH_WIDTH, glyphFor } from './glyphs.ts';
import { COLORS } from './colors.ts';

export interface TextStyle {
  scale?: number;
  color?: string;
  align?: 'left' | 'center' | 'right';
}

const LETTER_SPACING = GLYPH_WIDTH + 1;
/** Empty rows above the letters, for the dots of Ä and Ö and the outline. */
const TOP_MARGIN = 3;
const IMAGE_HEIGHT = 12;
const MAX_CACHED_TEXTS = 400;
const ALIGNMENT = { left: 0, center: 0.5, right: 1 };

/** Drawing letters pixel by pixel is slow, so finished texts are kept as images. */
const cache = new Map<string, HTMLCanvasElement>();

export const letterWidth = (scale: number): number => LETTER_SPACING * scale;

export const textWidth = (text: string, scale = 1): number =>
  (text.length * LETTER_SPACING - 1) * scale;

export function drawText(
  context: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  { scale = 1, color = COLORS.white, align = 'left' }: TextStyle = {},
) {
  const image = textImage(text.toUpperCase(), scale, color);
  const left = Math.round(x - textWidth(text, scale) * ALIGNMENT[align]);
  context.drawImage(image, left - scale, Math.round(y) - TOP_MARGIN * scale);
}

/** Centers the text on the screen and shrinks it if it would not fit. */
export function drawCenteredText(
  context: CanvasRenderingContext2D,
  text: string,
  y: number,
  scale: number,
  color: string,
) {
  const { width } = context.canvas;
  while (scale > 1 && textWidth(text, scale) > width - 8) scale--;
  drawText(context, text, width / 2, y, { scale, color, align: 'center' });
}

function textImage(text: string, scale: number, color: string): HTMLCanvasElement {
  const key = `${text}|${scale}|${color}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const image = document.createElement('canvas');
  image.width = textWidth(text, scale) + 2 * scale;
  image.height = IMAGE_HEIGHT * scale;
  const context = image.getContext('2d')!;
  const pixels = textPixels(text);
  const paint = (offsetX: number, offsetY: number) => {
    for (const [x, y] of pixels) {
      const left = (x + 1 + offsetX) * scale;
      const top = (y + TOP_MARGIN + offsetY) * scale;
      context.fillRect(left, top, scale, scale);
    }
  };
  context.fillStyle = COLORS.outline;
  for (const offsetX of [-1, 0, 1]) for (const offsetY of [-1, 0, 1]) paint(offsetX, offsetY);
  context.fillStyle = color;
  paint(0, 0);

  if (cache.size > MAX_CACHED_TEXTS) cache.clear();
  cache.set(key, image);
  return image;
}

function textPixels(text: string): [number, number][] {
  const pixels: [number, number][] = [];
  [...text].forEach((character, index) => {
    const glyph = glyphFor(character);
    if (!glyph) return;
    const left = index * LETTER_SPACING;
    glyph.rows.forEach((row, y) => {
      [...row].forEach((ink, x) => {
        if (ink === '#') pixels.push([left + x, y]);
      });
    });
    if (glyph.hasDots) pixels.push([left + 1, -2], [left + 3, -2]);
  });
  return pixels;
}
