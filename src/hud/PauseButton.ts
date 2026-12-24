/** The small pause button in the top right corner. Shown only during a song. */
import type { Point, ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';

const SIZE = 13;
const MARGIN = 6;
const TOP = 4;
/** The touch area reaches the corner of the screen and is large enough for a thumb. */
const TOUCH_AREA_SIZE = 34;

/** How much room the button needs at the right end of the status bar. */
export const PAUSE_BUTTON_SPACE = SIZE + MARGIN;

export function isOnPauseButton({ x, y }: Point, layout: ScreenLayout): boolean {
  return x >= layout.width - TOUCH_AREA_SIZE && y <= layout.safeTop + TOUCH_AREA_SIZE;
}

export function drawPauseButton(context: CanvasRenderingContext2D, layout: ScreenLayout) {
  const left = layout.width - MARGIN - SIZE;
  const top = layout.safeTop + TOP;
  context.fillStyle = COLORS.outline;
  context.fillRect(left, top, SIZE, SIZE);
  context.fillStyle = COLORS.paper;
  context.fillRect(left + 3, top + 3, 2, SIZE - 6);
  context.fillRect(left + SIZE - 5, top + 3, 2, SIZE - 6);
}
