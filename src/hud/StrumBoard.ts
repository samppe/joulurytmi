/**
 * The board of the strummed songs: colored bars tell which chord to hold, and arrows tell when and
 * in which direction to swipe over the strings.
 */
import type { StrumView } from '../GameView.ts';
import type { ChordButton, ChordHold, Direction } from '../song/StrumSong.ts';
import { strumAreasOf } from '../strumAreas.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawText } from './PixelFont.ts';
import type { ControlTexts } from './texts.ts';
import {
  FAR_SCALE,
  PASSED_SECONDS,
  STEEL,
  VISIBLE_SECONDS,
  drawBeats,
  drawBoard,
  drawEllipse,
  drawSparks,
  heightAt,
  perspectiveOf,
  scaleAt,
  type Perspective,
} from './perspective.ts';

type Context = CanvasRenderingContext2D;

const CHORDS: Record<ChordButton, { color: string; dark: string; light: string }> = {
  first: { color: '#e83048', dark: '#6c1428', light: '#ffb0b8' },
  second: { color: '#48b4f8', dark: '#184878', light: '#d8f4ff' },
};
const ARROWS: Record<Direction, { color: string; light: string }> = {
  down: { color: '#ffc830', light: '#fff0a0' },
  up: { color: '#50e08c', light: '#d0ffe0' },
};
const CHORD_NAMES = ['first', 'second'] as const;
const BUTTON = { radiusX: 23, radiusY: 13 };
const BAR_HALF_WIDTH = 13;
const ARROW = { halfWidth: 21, height: 26 };
const STRINGS = { count: 5, spacing: 6, halfWidth: 46 };
const HIT_SECONDS = 0.22;
const VIBRATION_SECONDS = 0.3;
const LONG_AGO = -9;

export class StrumBoard {
  private readonly context: Context;
  private strummedAt = LONG_AGO;
  private strumDirection: Direction = 'down';
  private hitAt = LONG_AGO;

  constructor(context: Context) {
    this.context = context;
  }

  showStrum(direction: Direction, seconds: number) {
    this.strummedAt = seconds;
    this.strumDirection = direction;
  }

  showHit(seconds: number) {
    this.hitAt = seconds;
  }

  draw(
    layout: ScreenLayout,
    { round, time }: Pick<StrumView, 'round' | 'time'>,
    seconds: number,
    { keys }: ControlTexts,
  ) {
    const { context } = this;
    const perspective = perspectiveOf(layout);
    const areas = strumAreasOf(layout.width);
    const halfWidth = areas.boardWidth / 2 - 2;

    drawBoard(context, perspective, halfWidth);
    drawBeats(context, perspective, halfWidth, round.song.stepTimes, time);
    for (const hold of round.song.holds) {
      if (hold.start - time > VISIBLE_SECONDS || hold.end < time) continue;
      this.drawHold(perspective, areas[hold.chord], hold, time, round.heldChord === hold.chord);
    }
    for (const chord of CHORD_NAMES) {
      const x = perspective.centerX + areas[chord];
      this.drawButton(x, perspective.targetY, chord, round.heldChord === chord, keys?.[chord]);
    }
    this.drawStrings(perspective, areas.strings, seconds);

    // The nearest arrows are drawn last, on top of the others.
    for (let i = round.notes.length - 1; i >= 0; i--) {
      const { time: noteTime, direction, result } = round.notes[i];
      const timeLeft = noteTime - time;
      if (timeLeft > VISIBLE_SECONDS || timeLeft < -PASSED_SECONDS) continue;
      if (result === 'good' || result === 'perfect') continue;
      const scale = scaleAt(timeLeft);
      const x = perspective.centerX + areas.strings * scale;
      this.drawArrow(x, heightAt(perspective, scale), scale, direction, result === 'missed');
    }
  }

  /** A blinking frame that points out the strings. */
  drawFrame(layout: ScreenLayout, seconds: number) {
    if (seconds % 0.8 > 0.5) return;
    const { context } = this;
    const { centerX, targetY } = perspectiveOf(layout);
    const width = STRINGS.halfWidth * 2 + 10;
    const height = (STRINGS.count - 1) * STRINGS.spacing + 15;
    const left = Math.round(centerX + strumAreasOf(layout.width).strings - width / 2);
    const top = Math.round(targetY - height / 2);
    context.strokeStyle = COLORS.yellow;
    context.lineWidth = 2;
    context.strokeRect(left, top, width, height);
  }

  private drawHold(
    perspective: Perspective,
    laneX: number,
    { start, end, chord }: ChordHold,
    time: number,
    isHeld: boolean,
  ) {
    const { context } = this;
    const { color, dark, light } = CHORDS[chord];
    const { horizonY, targetY, centerX } = perspective;
    const isActive = start <= time;
    const nearScale = scaleAt(Math.max(0, start - time));
    const farScale = Math.max(FAR_SCALE, scaleAt(end - time));
    const bottom = Math.round(heightAt(perspective, nearScale));
    for (let y = Math.round(heightAt(perspective, farScale)); y < bottom; y++) {
      const scale = (y - horizonY) / (targetY - horizonY);
      const x = Math.round(centerX + laneX * scale);
      const halfWidth = Math.max(1, Math.round(BAR_HALF_WIDTH * scale));
      context.fillStyle = dark;
      context.fillRect(x - halfWidth, y, halfWidth * 2, 1);
      context.fillStyle = isActive && isHeld ? light : color;
      const inner = Math.max(1, Math.round(halfWidth * 0.7));
      context.fillRect(x - inner, y, inner * 2, 1);
    }
  }

  private drawButton(
    x: number,
    targetY: number,
    chord: ChordButton,
    isHeld: boolean,
    key?: string,
  ) {
    const { context } = this;
    const { color, dark, light } = CHORDS[chord];
    const { radiusX, radiusY } = BUTTON;
    const y = targetY + (isHeld ? 3 : 0);
    drawEllipse(context, x, targetY + 6, radiusX + 2, radiusY + 2, COLORS.outline);
    drawEllipse(context, x, y, radiusX + 2, radiusY + 2, COLORS.outline);
    drawEllipse(context, x, y, radiusX, radiusY, color);
    drawEllipse(context, x, y, radiusX - 6, radiusY - 4, isHeld ? light : dark);
    if (key) drawText(context, key, x, y - 6, { scale: 2, align: 'center' });
  }

  private drawStrings({ centerX, targetY }: Perspective, laneX: number, seconds: number) {
    const { context } = this;
    const { count, spacing, halfWidth } = STRINGS;
    const x = Math.round(centerX + laneX);
    const top = Math.round(targetY - ((count - 1) * spacing) / 2);
    const age = (seconds - this.strummedAt) / VIBRATION_SECONDS;
    context.fillStyle = COLORS.outline;
    context.fillRect(x - halfWidth - 3, top - 5, halfWidth * 2 + 6, (count - 1) * spacing + 11);
    for (let index = 0; index < count; index++) {
      const y = top + index * spacing;
      const swing = age < 1 ? Math.round(Math.sin(seconds * 90 + index) * 2 * (1 - age)) : 0;
      context.fillStyle = age < 1 ? ARROWS[this.strumDirection].light : STEEL;
      context.fillRect(x - halfWidth, y, 8, 1);
      context.fillRect(x + halfWidth - 8, y, 8, 1);
      context.fillRect(x - halfWidth + 8, y + swing, halfWidth * 2 - 16, 1);
    }
    const hitProgress = (seconds - this.hitAt) / HIT_SECONDS;
    if (hitProgress < 1) {
      const { light } = ARROWS[this.strumDirection];
      drawSparks(context, x, targetY, halfWidth * 0.8, hitProgress, light);
    }
  }

  private drawArrow(x: number, y: number, scale: number, direction: Direction, isMissed: boolean) {
    const { color, light } = ARROWS[direction];
    const halfWidth = ARROW.halfWidth * scale;
    const height = ARROW.height * scale;
    this.fillArrow(x, y, halfWidth + 3, height + 5, direction, COLORS.outline);
    this.fillArrow(x, y, halfWidth, height, direction, isMissed ? STEEL : color);
    if (!isMissed) this.fillArrow(x, y, halfWidth * 0.4, height * 0.5, direction, light);
  }

  private fillArrow(
    x: number,
    y: number,
    halfWidth: number,
    height: number,
    direction: Direction,
    color: string,
  ) {
    const { context } = this;
    context.fillStyle = color;
    const rows = Math.max(2, Math.round(height));
    const top = Math.round(y - rows / 2);
    for (let row = 0; row < rows; row++) {
      // Counted from the tail to the tip.
      const progress = (direction === 'down' ? row + 0.5 : rows - row - 0.5) / rows;
      const share = progress < 0.4 ? 0.42 : (1 - progress) / 0.6;
      const rowHalfWidth = Math.max(1, Math.round(halfWidth * share));
      context.fillRect(Math.round(x) - rowHalfWidth, top + row, rowHalfWidth * 2, 1);
    }
  }
}
