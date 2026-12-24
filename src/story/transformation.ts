/** The timing of the show after the last song, in seconds: darkness, a count-in, black metal. */

export const BEATS_PER_SECOND = 2.5;
const BEAT = 1 / BEATS_PER_SECOND;

export const METAL_AT = 5;
export const STICK_HITS = [4, 3, 2, 1].map((beatsLeft) => METAL_AT - beatsLeft * BEAT);
export const LOGO_AT = 6.2;
/** From here on a tap returns to the title. */
export const FINALE_AT = 8;

const LIGHTS_OUT_SECONDS = 1.4;
const FLASH_SECONDS = 0.6;

/** 0 is normal light and 1 is complete darkness. */
export function darknessAt(time: number): number {
  return time < METAL_AT ? Math.min(Math.max(time, 0) / LIGHTS_OUT_SECONDS, 1) : 0;
}

/** A single white flash that fades from 1 to 0. Never repeated, for photosensitive players. */
export function flashAt(time: number): number {
  const progress = (time - METAL_AT) / FLASH_SECONDS;
  return progress >= 0 && progress < 1 ? 1 - progress : 0;
}
