/** Where the chord buttons and the strings are. The picture and the touch areas share these. */
import { perspectiveOf } from './hud/perspective.ts';
import type { Point, ScreenLayout } from './Viewport.ts';

const MAX_BOARD_WIDTH = 300;
/** The chord buttons can be touched this much above their middles, and anywhere below. */
const CHORD_REACH = 48;

export interface StrumAreas {
  readonly boardWidth: number;
  /** The middles of the chord buttons and the strings, from the middle of the screen. */
  readonly first: number;
  readonly second: number;
  readonly strings: number;
}

export function strumAreasOf(screenWidth: number): StrumAreas {
  const boardWidth = Math.min(screenWidth, MAX_BOARD_WIDTH);
  return {
    boardWidth,
    first: boardWidth * -0.37,
    second: boardWidth * -0.14,
    strings: boardWidth * 0.24,
  };
}

/** The strings can be strummed anywhere on the screen, except on the chord buttons. */
export function strumAreaAt({ x, y }: Point, layout: ScreenLayout): 'first' | 'second' | 'strings' {
  const { boardWidth, first, second } = strumAreasOf(layout.width);
  if (y < perspectiveOf(layout).targetY - CHORD_REACH) return 'strings';
  const fromCenter = x - layout.width / 2;
  if (fromCenter < (first + second) / 2) return 'first';
  return fromCenter < boardWidth * -0.02 ? 'second' : 'strings';
}
