/** Notes that come from the band towards the player, along a board that gets narrower far away. */
import type { ScreenLayout } from '../Viewport.ts';

/** How long a note is visible before it has to be played. */
export const VISIBLE_SECONDS = 1.25;
/** Missed notes slide past their target. */
export const PASSED_SECONDS = 0.12;
/** The notes start at this share of their final size and distance from the horizon. */
export const FAR_SCALE = 0.2;

export interface Perspective {
  readonly centerX: number;
  readonly horizonY: number;
  /** Where the notes are played. */
  readonly targetY: number;
}

export function perspectiveOf(layout: ScreenLayout): Perspective {
  const { width, height, safeBottom, isPortrait } = layout;
  return {
    centerX: width / 2,
    // The top of the visible part is just in front of the band.
    horizonY: isPortrait ? height * 0.5 : height * 0.48,
    targetY: height - safeBottom - (isPortrait ? 46 : 24),
  };
}

/** 1 at the target, smaller further away. */
export function scaleAt(timeLeft: number): number {
  const distance = timeLeft / VISIBLE_SECONDS;
  return 1 / (1 + distance * (1 / FAR_SCALE - 1));
}

export const heightAt = ({ horizonY, targetY }: Perspective, scale: number): number =>
  horizonY + (targetY - horizonY) * scale;

const BOARD = '#100e1e';
export const STEEL = '#8c94b8';

/** @param halfWidth at the target */
export function drawBoard(
  context: CanvasRenderingContext2D,
  perspective: Perspective,
  halfWidth: number,
  drawRow?: (y: number, scale: number, lineWidth: number) => void,
) {
  const { centerX, horizonY, targetY } = perspective;
  const top = Math.round(heightAt(perspective, FAR_SCALE));
  for (let y = top; y < context.canvas.height; y++) {
    const scale = (y - horizonY) / (targetY - horizonY);
    const rowHalfWidth = Math.round(halfWidth * scale);
    const left = Math.round(centerX) - rowHalfWidth;
    context.fillStyle = BOARD;
    // Every other pixel is left out, so that the ground shows through.
    for (let x = left + ((left + y) & 1); x < left + rowHalfWidth * 2; x += 2) {
      context.fillRect(x, y, 1, 1);
    }
    const lineWidth = Math.max(1, Math.round(2 * scale));
    context.fillStyle = STEEL;
    context.fillRect(left, y, lineWidth, 1);
    context.fillRect(left + rowHalfWidth * 2 - lineWidth, y, lineWidth, 1);
    drawRow?.(y, scale, lineWidth);
  }
}

/** Lines across the board on every beat, thicker at the beginning of a bar. */
export function drawBeats(
  context: CanvasRenderingContext2D,
  perspective: Perspective,
  halfWidth: number,
  stepTimes: readonly number[],
  time: number,
) {
  context.fillStyle = STEEL;
  for (let step = 0; step < stepTimes.length; step += 4) {
    const timeLeft = stepTimes[step] - time;
    if (timeLeft < 0) continue;
    if (timeLeft > VISIBLE_SECONDS) break;
    const scale = scaleAt(timeLeft);
    const rowHalfWidth = Math.round(halfWidth * scale);
    const y = Math.round(heightAt(perspective, scale));
    const left = Math.round(perspective.centerX) - rowHalfWidth;
    context.fillRect(left, y, rowHalfWidth * 2, step % 16 === 0 ? 2 : 1);
  }
}

/** The canvas's own ellipse would have smooth edges. */
export function drawEllipse(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  color: string,
) {
  context.fillStyle = color;
  for (let row = -Math.floor(radiusY); row <= radiusY; row++) {
    const halfWidth = Math.round(radiusX * Math.sqrt(Math.max(0, 1 - (row / radiusY) ** 2)));
    context.fillRect(Math.round(x) - halfWidth, Math.round(y) + row, halfWidth * 2, 1);
  }
}

/** @param progress from 0 to 1 */
export function drawSparks(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  progress: number,
  color: string,
) {
  context.fillStyle = color;
  const size = progress < 0.5 ? 4 : 2;
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI + (i / 9) * Math.PI;
    const distance = radius * (0.7 + progress * 0.9);
    const sparkX = Math.round(x + Math.cos(angle) * distance);
    const sparkY = Math.round(y + Math.sin(angle) * distance);
    context.fillRect(sparkX, sparkY, size, size);
  }
}
