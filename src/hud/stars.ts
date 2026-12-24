/** Draws the three stars of a song, of which some are earned. */
import { COLORS } from './colors.ts';

const SHAPE = [
  '....#....',
  '....#....',
  '...###...',
  '#########',
  '.#######.',
  '..#####..',
  '..#####..',
  '.###.###.',
  '.#.....#.',
];
export const STAR_SIZE = SHAPE.length;
const STAR_COUNT = 3;
const SPACING = 12;
const EMPTY = '#5a5678';

export const starsWidth = (scale: number) => (SPACING * (STAR_COUNT - 1) + SHAPE.length) * scale;

/** Finished images by the number of earned stars and the scale. */
const cache = new Map<string, HTMLCanvasElement>();

export function drawStars(
  context: CanvasRenderingContext2D,
  left: number,
  top: number,
  earned: number,
  scale = 1,
) {
  const key = `${earned}|${scale}`;
  const image = cache.get(key) ?? createImage(earned, scale);
  cache.set(key, image);
  // The outline is one pixel wide.
  context.drawImage(image, Math.round(left) - 1, Math.round(top) - 1);
}

/** One earned star. */
export function drawStar(
  context: CanvasRenderingContext2D,
  left: number,
  top: number,
  scale: number,
) {
  context.fillStyle = COLORS.outline;
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) paint(context, left + x, top + y, scale);
  context.fillStyle = COLORS.yellow;
  paint(context, left, top, scale);
}

function createImage(earned: number, scale: number): HTMLCanvasElement {
  const image = document.createElement('canvas');
  image.width = starsWidth(scale) + 2;
  image.height = SHAPE.length * scale + 2;
  const context = image.getContext('2d')!;
  for (let index = 0; index < STAR_COUNT; index++) {
    const left = 1 + index * SPACING * scale;
    context.fillStyle = COLORS.outline;
    for (const offsetX of [-1, 0, 1]) {
      for (const offsetY of [-1, 0, 1]) paint(context, left + offsetX, 1 + offsetY, scale);
    }
    context.fillStyle = index < earned ? COLORS.yellow : EMPTY;
    paint(context, left, 1, scale);
  }
  return image;
}

function paint(context: CanvasRenderingContext2D, left: number, top: number, scale: number) {
  SHAPE.forEach((row, y) => {
    [...row].forEach((ink, x) => {
      if (ink === '#') context.fillRect(left + x * scale, top + y * scale, scale, scale);
    });
  });
}
