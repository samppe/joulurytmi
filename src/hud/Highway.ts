/**
 * The two lanes of the metal songs. Notes come from the band towards the player, and have to be
 * pressed when they reach the buttons at the bottom of the screen.
 */
import type { MetalView } from '../GameView.ts';
import type { Lane } from '../song/MetalSong.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';

/** How long a note is visible before it has to be pressed. */
const VISIBLE_SECONDS = 1.25;
/** Missed notes slide past the buttons. */
const PASSED_SECONDS = 0.12;
/** The notes start at this share of their final size and distance from the horizon. */
const FAR_SCALE = 0.2;
const PRESS_SECONDS = 0.12;
const HIT_SECONDS = 0.22;

const BUTTON = { radiusX: 34, radiusY: 15 };
const NOTE = { radiusX: 26, radiusY: 10 };
const LANES: Record<Lane, { side: number; color: string; dark: string; light: string }> = {
  left: { side: -1, color: '#e83048', dark: '#6c1428', light: '#ffb0b8' },
  right: { side: 1, color: '#48b4f8', dark: '#184878', light: '#d8f4ff' },
};
const BOARD = '#100e1e';
const STEEL = '#8c94b8';
const LANE_NAMES = ['left', 'right'] as const;
const LONG_AGO = -9;

interface LaneState {
  pressedAt: number;
  hitAt: number;
  missedAt: number;
}

interface Geometry {
  centerX: number;
  horizonY: number;
  buttonY: number;
  /** From the center to the middle of a button. */
  laneDistance: number;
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

  draw(layout: ScreenLayout, { round, time }: MetalView, seconds: number) {
    const geometry = measure(layout);
    this.drawBoard(geometry);
    this.drawBeats(geometry, round.song.stepTimes, time);
    for (const lane of LANE_NAMES) this.drawButton(geometry, lane, seconds);
    // The nearest notes are drawn last, on top of the others.
    for (let i = round.notes.length - 1; i >= 0; i--) {
      const note = round.notes[i];
      const timeLeft = note.time - time;
      if (timeLeft > VISIBLE_SECONDS || timeLeft < -PASSED_SECONDS) continue;
      if (note.result === 'good' || note.result === 'perfect') continue;
      this.drawNote(geometry, note.lane, scaleAt(timeLeft), note.result === 'missed');
    }
  }

  private drawBoard(geometry: Geometry) {
    const { context } = this;
    const { horizonY, buttonY, centerX, laneDistance } = geometry;
    const bottom = context.canvas.height;
    const top = Math.round(horizonY + (buttonY - horizonY) * FAR_SCALE);
    for (let y = top; y < bottom; y++) {
      const scale = (y - horizonY) / (buttonY - horizonY);
      const halfWidth = Math.round((laneDistance + BUTTON.radiusX + 6) * scale);
      const left = Math.round(centerX) - halfWidth;
      context.fillStyle = BOARD;
      // Every other pixel is left out, so that the snow shows through.
      for (let x = left + ((left + y) & 1); x < left + halfWidth * 2; x += 2) {
        context.fillRect(x, y, 1, 1);
      }
      const edge = Math.max(1, Math.round(2 * scale));
      context.fillStyle = STEEL;
      context.fillRect(left, y, edge, 1);
      context.fillRect(left + halfWidth * 2 - edge, y, edge, 1);
      for (const lane of LANE_NAMES) {
        const x = Math.round(centerX + LANES[lane].side * laneDistance * scale);
        context.fillStyle = LANES[lane].dark;
        context.fillRect(x - edge, y, edge * 2, 1);
      }
    }
  }

  private drawBeats(geometry: Geometry, stepTimes: readonly number[], time: number) {
    const { context } = this;
    const { horizonY, buttonY, centerX, laneDistance } = geometry;
    context.fillStyle = STEEL;
    for (let step = 0; step < stepTimes.length; step += 4) {
      const timeLeft = stepTimes[step] - time;
      if (timeLeft < 0) continue;
      if (timeLeft > VISIBLE_SECONDS) break;
      const scale = scaleAt(timeLeft);
      const halfWidth = Math.round((laneDistance + BUTTON.radiusX) * scale);
      const y = Math.round(horizonY + (buttonY - horizonY) * scale);
      const isBar = step % 16 === 0;
      context.fillRect(Math.round(centerX) - halfWidth, y, halfWidth * 2, isBar ? 2 : 1);
    }
  }

  private drawButton({ centerX, buttonY, laneDistance }: Geometry, lane: Lane, seconds: number) {
    const { side, color, dark, light } = LANES[lane];
    const { pressedAt, hitAt, missedAt } = this.lanes[lane];
    const { radiusX, radiusY } = BUTTON;
    const x = centerX + side * laneDistance;
    const isPressed = seconds - pressedAt < PRESS_SECONDS;
    const isMissed = seconds - missedAt < PRESS_SECONDS;
    const y = buttonY + (isPressed ? 3 : 0);
    this.ellipse(x, buttonY + 6, radiusX + 2, radiusY + 2, COLORS.outline);
    this.ellipse(x, y, radiusX + 2, radiusY + 2, COLORS.outline);
    this.ellipse(x, y, radiusX, radiusY, isMissed ? STEEL : color);
    this.ellipse(x, y, radiusX - 6, radiusY - 4, isPressed ? light : dark);

    const hitProgress = (seconds - hitAt) / HIT_SECONDS;
    if (hitProgress < 1) this.drawSparks(x, buttonY, hitProgress, light);
  }

  private drawSparks(x: number, y: number, progress: number, color: string) {
    const { context } = this;
    context.fillStyle = color;
    const size = progress < 0.5 ? 4 : 2;
    for (let i = 0; i < 10; i++) {
      const angle = Math.PI + (i / 9) * Math.PI;
      const distance = 0.7 + progress * 0.9;
      const sparkX = x + Math.cos(angle) * BUTTON.radiusX * distance;
      const sparkY = y + Math.sin(angle) * BUTTON.radiusX * distance;
      context.fillRect(Math.round(sparkX), Math.round(sparkY), size, size);
    }
  }

  private drawNote(geometry: Geometry, lane: Lane, scale: number, isMissed: boolean) {
    const { centerX, horizonY, buttonY, laneDistance } = geometry;
    const { side, color, dark, light } = LANES[lane];
    const x = centerX + side * laneDistance * scale;
    const y = horizonY + (buttonY - horizonY) * scale;
    const radiusX = NOTE.radiusX * scale;
    const radiusY = NOTE.radiusY * scale;
    const thickness = 5 * scale;
    this.ellipse(x, y, radiusX + 2, radiusY + 2, COLORS.outline);
    this.ellipse(x, y, radiusX, radiusY, isMissed ? STEEL : dark);
    this.ellipse(x, y - thickness, radiusX + 1, radiusY + 1, COLORS.outline);
    this.ellipse(x, y - thickness, radiusX, radiusY, isMissed ? STEEL : color);
    this.ellipse(x, y - thickness, radiusX * 0.5, radiusY * 0.45, isMissed ? STEEL : light);
  }

  /** The canvas's own ellipse would have smooth edges. */
  private ellipse(x: number, y: number, radiusX: number, radiusY: number, color: string) {
    this.context.fillStyle = color;
    for (let row = -Math.floor(radiusY); row <= radiusY; row++) {
      const halfWidth = Math.round(radiusX * Math.sqrt(Math.max(0, 1 - (row / radiusY) ** 2)));
      this.context.fillRect(Math.round(x) - halfWidth, Math.round(y) + row, halfWidth * 2, 1);
    }
  }
}

function measure({ width, height, safeBottom, isPortrait }: ScreenLayout): Geometry {
  const buttonY = height - safeBottom - (isPortrait ? 46 : 24);
  return {
    centerX: width / 2,
    // The top of the visible part is just in front of the band.
    horizonY: isPortrait ? height * 0.5 : height * 0.48,
    buttonY,
    laneDistance: Math.min(width * 0.27, 90),
  };
}

/** Perspective: 1 at the buttons, smaller further away. */
function scaleAt(timeLeft: number): number {
  const distance = timeLeft / VISIBLE_SECONDS;
  return 1 / (1 + distance * (1 / FAR_SCALE - 1));
}
