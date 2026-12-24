/**
 * The two lanes of the metal songs. Notes come from the band towards the player, and have to be
 * pressed when they reach the buttons at the bottom of the screen.
 */
import type { MetalView } from '../GameView.ts';
import type { Lane } from '../song/MetalSong.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawText } from './PixelFont.ts';
import type { ControlTexts } from './texts.ts';
import {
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

const PRESS_SECONDS = 0.12;
const HIT_SECONDS = 0.22;

const BUTTON = { radiusX: 34, radiusY: 15 };
const NOTE = { radiusX: 26, radiusY: 10 };
const LANES: Record<Lane, { side: number; color: string; dark: string; light: string }> = {
  left: { side: -1, color: '#e83048', dark: '#6c1428', light: '#ffb0b8' },
  right: { side: 1, color: '#48b4f8', dark: '#184878', light: '#d8f4ff' },
};
const LANE_NAMES = ['left', 'right'] as const;
const LONG_AGO = -9;

interface LaneState {
  pressedAt: number;
  hitAt: number;
  missedAt: number;
}

interface Geometry extends Perspective {
  /** From the center to the middle of a button. */
  readonly laneDistance: number;
}

export class Highway {
  private readonly context: CanvasRenderingContext2D;
  private readonly lanes: Record<Lane, LaneState> = {
    left: { pressedAt: LONG_AGO, hitAt: LONG_AGO, missedAt: LONG_AGO },
    right: { pressedAt: LONG_AGO, hitAt: LONG_AGO, missedAt: LONG_AGO },
  };

  constructor(context: CanvasRenderingContext2D) {
    this.context = context;
  }

  showPress(lane: Lane, seconds: number) {
    this.lanes[lane].pressedAt = seconds;
  }

  showHit(lane: Lane, seconds: number) {
    this.lanes[lane].hitAt = seconds;
  }

  showMiss(lane: Lane, seconds: number) {
    this.lanes[lane].missedAt = seconds;
  }

  draw(layout: ScreenLayout, { round, time }: MetalView, seconds: number, { keys }: ControlTexts) {
    const { context } = this;
    const laneDistance = Math.min(layout.width * 0.27, 90);
    const geometry = { ...perspectiveOf(layout), laneDistance };
    drawBoard(context, geometry, laneDistance + BUTTON.radiusX + 6, (y, scale, lineWidth) => {
      for (const lane of LANE_NAMES) {
        const x = Math.round(geometry.centerX + LANES[lane].side * laneDistance * scale);
        context.fillStyle = LANES[lane].dark;
        context.fillRect(x - lineWidth, y, lineWidth * 2, 1);
      }
    });
    drawBeats(context, geometry, laneDistance + BUTTON.radiusX, round.song.stepTimes, time);
    for (const lane of LANE_NAMES) this.drawButton(geometry, lane, seconds, keys?.[lane]);
    // The nearest notes are drawn last, on top of the others.
    for (let i = round.notes.length - 1; i >= 0; i--) {
      const note = round.notes[i];
      const timeLeft = note.time - time;
      if (timeLeft > VISIBLE_SECONDS || timeLeft < -PASSED_SECONDS) continue;
      if (note.result === 'good' || note.result === 'perfect') continue;
      this.drawNote(geometry, note.lane, scaleAt(timeLeft), note.result === 'missed');
    }
  }

  private drawButton(
    { centerX, targetY, laneDistance }: Geometry,
    lane: Lane,
    seconds: number,
    key?: string,
  ) {
    const { context } = this;
    const { side, color, dark, light } = LANES[lane];
    const { pressedAt, hitAt, missedAt } = this.lanes[lane];
    const { radiusX, radiusY } = BUTTON;
    const x = centerX + side * laneDistance;
    const isPressed = seconds - pressedAt < PRESS_SECONDS;
    const isMissed = seconds - missedAt < PRESS_SECONDS;
    const y = targetY + (isPressed ? 3 : 0);
    drawEllipse(context, x, targetY + 6, radiusX + 2, radiusY + 2, COLORS.outline);
    drawEllipse(context, x, y, radiusX + 2, radiusY + 2, COLORS.outline);
    drawEllipse(context, x, y, radiusX, radiusY, isMissed ? STEEL : color);
    drawEllipse(context, x, y, radiusX - 6, radiusY - 4, isPressed ? light : dark);
    if (key) drawText(context, key, x, y - 6, { scale: 2, align: 'center' });

    const hitProgress = (seconds - hitAt) / HIT_SECONDS;
    if (hitProgress < 1) drawSparks(context, x, targetY, radiusX, hitProgress, light);
  }

  private drawNote(geometry: Geometry, lane: Lane, scale: number, isMissed: boolean) {
    const { context } = this;
    const { centerX, laneDistance } = geometry;
    const { side, color, dark, light } = LANES[lane];
    const x = centerX + side * laneDistance * scale;
    const y = heightAt(geometry, scale);
    const radiusX = NOTE.radiusX * scale;
    const radiusY = NOTE.radiusY * scale;
    const thickness = 5 * scale;
    drawEllipse(context, x, y, radiusX + 2, radiusY + 2, COLORS.outline);
    drawEllipse(context, x, y, radiusX, radiusY, isMissed ? STEEL : dark);
    drawEllipse(context, x, y - thickness, radiusX + 1, radiusY + 1, COLORS.outline);
    drawEllipse(context, x, y - thickness, radiusX, radiusY, isMissed ? STEEL : color);
    drawEllipse(context, x, y - thickness, radiusX * 0.5, radiusY * 0.45, isMissed ? STEEL : light);
  }
}
