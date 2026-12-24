/** After the last Christmas song: darkness, a count-in, black metal. */
import { METAL } from './looks.ts';
import type { Transformation } from './transformation.ts';

const BEATS_PER_SECOND = 2.5;
const BEAT = 1 / BEATS_PER_SECOND;
const MUSIC_AT = 5;
const LIGHTS_OUT_SECONDS = 1.4;

export const STICK_HITS = [4, 3, 2, 1].map((beatsLeft) => MUSIC_AT - beatsLeft * BEAT);

export const BLACK_METAL: Transformation = {
  name: 'blackMetal',
  startLook: null,
  changes: [{ at: MUSIC_AT, look: METAL }],
  musicAt: MUSIC_AT,
  beatsPerSecond: BEATS_PER_SECOND,
  logoAt: 6.2,
  finaleAt: 8,
  darknessAt: (time) => (time < MUSIC_AT ? Math.min(Math.max(time, 0) / LIGHTS_OUT_SECONDS, 1) : 0),
  shakeAt: () => 0,
  starFlightAt: () => 0,
};
