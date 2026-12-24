/** Where the chord buttons and the strings are. The picture and the touch areas share these. */

const MAX_BOARD_WIDTH = 300;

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

/** A touch belongs to the nearest one, and the strings get everything to the right of them too. */
export function strumAreaAt(x: number, screenWidth: number): 'first' | 'second' | 'strings' {
  const { boardWidth, first, second } = strumAreasOf(screenWidth);
  const fromCenter = x - screenWidth / 2;
  if (fromCenter < (first + second) / 2) return 'first';
  return fromCenter < boardWidth * -0.02 ? 'second' : 'strings';
}
