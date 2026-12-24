/**
 * The animated instructions before the first strummed song. A hand swipes in different parts of the
 * screen exactly when an arrow reaches the strings: the time matters, the place does not. Those who
 * play with a keyboard see two keys instead of the hand.
 */
import { StrumRound } from '../rules/StrumRound.ts';
import { defineStrumSong, type Direction } from '../song/StrumSong.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawCenteredText, drawText } from './PixelFont.ts';
import { drawDitheredVeil, isBlinkVisible } from './screens.ts';
import { StrumBoard } from './StrumBoard.ts';
import type { ControlTexts } from './texts.ts';

type Context = CanvasRenderingContext2D;

const DEMO_SONG = defineStrumSong({
  title: '',
  composer: '',
  sections: [
    { bars: 2, tempo: 80, drums: 'silent', harmony: 'Dm', strums: 'D.......U.......' },
    { bars: 1, tempo: 80, drums: 'silent', harmony: 'Dm' },
  ],
});
/** Where the hand swipes for each arrow, as shares of the screen. */
const PLACES = {
  portrait: [
    { x: 0.74, y: 0.62 },
    { x: 0.26, y: 0.44 },
    { x: 0.52, y: 0.34 },
    { x: 0.8, y: 0.5 },
  ],
  landscape: [
    { x: 0.84, y: 0.62 },
    { x: 0.14, y: 0.5 },
    { x: 0.68, y: 0.6 },
    { x: 0.3, y: 0.56 },
  ],
};
const SECONDS_BEFORE_FIRST = 1.5;
const SECONDS_AFTER_LAST = 1.1;
/** The arrow is on the strings in the middle of the swipe. */
const SWIPE_SECONDS = 0.36;
const SWIPE_HALF_LENGTH = 24;
const TRAIL_SECONDS = 0.3;
const TRAIL_COLORS: Record<Direction, string> = { down: '#ffc830', up: '#50e08c' };
/** # is the outline and o the skin. The tip of the finger is in the middle of the top. */
const HAND = [
  '....##......',
  '...#oo#.....',
  '...#oo#.....',
  '...#oo#.....',
  '...#oo###...',
  '...#oo#oo##.',
  '.###oo#oo#o#',
  '#oo#oooooo##',
  '#ooooooooo##',
  '.#oooooooo#.',
  '..#ooooooo#.',
  '..#oooooo#..',
  '..########..',
];
const HAND_PIXEL = 2;
const FINGERTIP_COLUMN = 5;
const KEY = { size: 30, gap: 6, depth: 4, pressSeconds: 0.25 };
const KEY_LABELS = { up: '↑', down: '↓' };

export class StrumTutorial {
  private readonly context: Context;
  private readonly board: StrumBoard;
  private round = new StrumRound(DEMO_SONG);
  private previousTime = 0;

  constructor(context: Context) {
    this.context = context;
    this.board = new StrumBoard(context);
  }

  /** The strings answer also when the player tries them. */
  showStrum(direction: Direction, seconds: number) {
    this.board.showStrum(direction, seconds);
  }

  draw(layout: ScreenLayout, seconds: number, canContinue: boolean, controls: ControlTexts) {
    const { context } = this;
    const time = this.advance(seconds);
    drawDitheredVeil(context);
    this.board.draw(layout, { round: this.round, time }, seconds, controls);
    this.board.drawFrame(layout, seconds);

    const y = layout.safeTop + (layout.isPortrait ? 34 : 12);
    const [headline, movement, timing] = controls.strumTutorial;
    drawCenteredText(context, headline, y, 2, COLORS.white);
    drawCenteredText(context, movement, y + 21, 1, COLORS.paper);
    drawCenteredText(context, timing, y + 34, 1, COLORS.yellow);
    if (canContinue && isBlinkVisible(seconds)) {
      drawCenteredText(context, controls.start, y + 50, 2, COLORS.yellow);
    }
    if (controls.keys) this.drawArrowKeys(layout, time);
    else this.drawHand(layout, time);
  }

  /** The keys are on top of each other like on a keyboard, and go down with the arrows. */
  private drawArrowKeys({ width, height, isPortrait }: ScreenLayout, time: number) {
    const { context } = this;
    const { size, gap, depth, pressSeconds } = KEY;
    const left = Math.round(width * (isPortrait ? 0.5 : 0.84) - size / 2);
    const middle = Math.round(height * (isPortrait ? 0.45 : 0.55));
    for (const direction of ['up', 'down'] as const) {
      const isPressed = DEMO_SONG.strums.some(
        (strum) =>
          strum.direction === direction && time >= strum.time && time < strum.time + pressSeconds,
      );
      const top = direction === 'up' ? middle - size - gap / 2 : middle + gap / 2;
      const capTop = top + (isPressed ? depth : 0);
      context.fillStyle = COLORS.outline;
      context.fillRect(left - 2, capTop - 2, size + 4, top + size + 2 - (capTop - 2));
      context.fillStyle = '#8c88a8';
      context.fillRect(left, capTop, size, top + size - capTop);
      context.fillStyle = isPressed ? TRAIL_COLORS[direction] : '#fff4e0';
      context.fillRect(left, capTop, size, size - depth);
      const label = { scale: 2, align: 'center' } as const;
      drawText(context, KEY_LABELS[direction], left + size / 2, capTop + 6, label);
    }
  }

  /** Plays the demonstration in a loop. Returns the time in its song. */
  private advance(seconds: number): number {
    const { strums } = DEMO_SONG;
    const start = strums[0].time - SECONDS_BEFORE_FIRST;
    const time = start + (seconds % (strums.at(-1)!.time + SECONDS_AFTER_LAST - start));
    if (time < this.previousTime) this.round = new StrumRound(DEMO_SONG);
    this.previousTime = time;
    for (const { time: strumTime, direction, result } of this.round.notes) {
      if (strumTime > time || result !== 'pending') continue;
      this.round.strum(direction, strumTime);
      this.board.showStrum(direction, seconds);
      this.board.showHit(seconds);
    }
    return time;
  }

  private drawHand(layout: ScreenLayout, time: number) {
    const { strums } = DEMO_SONG;
    const places = PLACES[layout.isPortrait ? 'portrait' : 'landscape'];
    /** Before (0), during and after (1) the swipe of the given arrow. */
    const progressOf = (index: number) => clamp((time - strums[index].time) / SWIPE_SECONDS + 0.5);
    const positionAt = (index: number, progress: number) => {
      const sign = strums[index].direction === 'down' ? 1 : -1;
      return {
        x: layout.width * places[index].x,
        y: layout.height * places[index].y + sign * (progress * 2 - 1) * SWIPE_HALF_LENGTH,
      };
    };

    const foundIndex = strums.findIndex(
      (strum) => time < strum.time + SWIPE_SECONDS / 2 + TRAIL_SECONDS,
    );
    const index = foundIndex < 0 ? strums.length - 1 : foundIndex;
    const progress = progressOf(index);
    const target = positionAt(index, progress);
    if (progress > 0) {
      const start = positionAt(index, 0);
      this.drawTrail(start.x, start.y, target.y, TRAIL_COLORS[strums[index].direction]);
    }
    // Glides to the next place between the swipes.
    let { x, y } = target;
    if (index > 0 && progress === 0) {
      const from = positionAt(index - 1, 1);
      const leftAt = strums[index - 1].time + SWIPE_SECONDS / 2 + TRAIL_SECONDS;
      const arrivesAt = strums[index].time - SWIPE_SECONDS;
      const share = smooth(clamp((time - leftAt) / (arrivesAt - leftAt)));
      x = from.x + (x - from.x) * share;
      y = from.y + (y - from.y) * share;
    }
    this.drawFinger(x, y);
  }

  private drawTrail(x: number, fromY: number, toY: number, color: string) {
    const { context } = this;
    const top = Math.round(Math.min(fromY, toY));
    const height = Math.round(Math.abs(toY - fromY));
    context.fillStyle = COLORS.outline;
    context.fillRect(Math.round(x) - 5, top - 2, 10, height + 4);
    context.fillStyle = color;
    context.fillRect(Math.round(x) - 3, top, 6, height);
  }

  private drawFinger(x: number, y: number) {
    const { context } = this;
    const left = Math.round(x) - FINGERTIP_COLUMN * HAND_PIXEL;
    HAND.forEach((row, rowIndex) => {
      [...row].forEach((pixel, column) => {
        if (pixel === '.') return;
        context.fillStyle = pixel === '#' ? COLORS.outline : '#fff4e0';
        const pixelY = Math.round(y) + rowIndex * HAND_PIXEL;
        context.fillRect(left + column * HAND_PIXEL, pixelY, HAND_PIXEL, HAND_PIXEL);
      });
    });
  }
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const smooth = (share: number) => share * share * (3 - 2 * share);
