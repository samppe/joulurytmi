/** Small helpers for movement. */

/** Slow start and slow end for a progress value; clamps to 0–1. */
export function easeInOut(progress: number): number {
  const x = Math.min(Math.max(progress, 0), 1);
  return x * x * (3 - 2 * x);
}

/** Swings between -1 and 1, one side per beat. */
export const swayAt = (beat: number): number => Math.sin(beat * Math.PI);

/** Jumps from 0 to 1 and back on every beat. */
export const bounceAt = (beat: number): number => Math.abs(swayAt(beat));
