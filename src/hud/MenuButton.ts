/** The button that leads to the song menu from a pause and from the result of a song. */
import type { Point, ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawText } from './PixelFont.ts';
import { TEXTS } from './texts.ts';

const WIDTH = 60;
const HEIGHT = 17;
const BOTTOM = 10;
/** In landscape the button is on the right, away from the rounded corner. */
const RIGHT = 34;
/** The touch area is this much larger on every side. */
const TOUCH_MARGIN = 8;

function placeOf({ width, height, safeBottom, isPortrait }: ScreenLayout) {
  const left = isPortrait ? Math.round((width - WIDTH) / 2) : width - RIGHT - WIDTH;
  return { left, top: height - safeBottom - BOTTOM - HEIGHT };
}

export function isOnMenuButton({ x, y }: Point, layout: ScreenLayout): boolean {
  const { left, top } = placeOf(layout);
  const isInside = (value: number, start: number, size: number) =>
    value >= start - TOUCH_MARGIN && value <= start + size + TOUCH_MARGIN;
  return isInside(x, left, WIDTH) && isInside(y, top, HEIGHT);
}

export function drawMenuButton(context: CanvasRenderingContext2D, layout: ScreenLayout) {
  const { left, top } = placeOf(layout);
  context.fillStyle = COLORS.lightBlue;
  context.fillRect(left, top, WIDTH, HEIGHT);
  context.fillStyle = COLORS.outline;
  context.fillRect(left + 1, top + 1, WIDTH - 2, HEIGHT - 2);
  drawText(context, TEXTS.songMenu, left + WIDTH / 2, top + 5, { align: 'center' });
}
