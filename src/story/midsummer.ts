/**
 * After the last metal song: the snow stops in the air, water begins to drip, and the ice breaks.
 * Then summer comes one drum hit at a time.
 */
import { easeInOut } from '../motion.ts';
import { METAL_SONG_LOOKS, SUMMER, change, type Look } from './looks.ts';
import type { Transformation } from './transformation.ts';

const BEATS_PER_SECOND = 2;
const MUSIC_AT = 12;
const STAR_FLIGHT = { from: 8.6, to: 11.6 };
const SHAKE_SECONDS = 1.1;

/** Slow at first, then faster and faster. */
export const DRIPS = [1.6, 2.6, 3.4, 4, 4.5, 4.9, 5.2, 5.45, 5.65, 5.8];
export const ICE_BREAKS_AT = 6;
/** One thing changes on each of these. */
export const DRUM_HITS = [7.4, 8.5, 9.4, 10.1, 10.6, 11];
export const DRUM_ROLL = { from: 11.25, to: MUSIC_AT };

const [GRASS_AT, FOREST_AT, CABIN_AT, FLOOR_AT, SNOWMAN_AT, LANTERNS_AT] = DRUM_HITS;

const winter = METAL_SONG_LOOKS.at(-1)!;
const steps: [number, Partial<Look>][] = [
  [0.3, { sky: 'stillness' }],
  [3.2, { sky: 'dawn' }],
  [ICE_BREAKS_AT, { hasLake: true, sky: 'thaw' }],
  [GRASS_AT, { ground: 'summer' }],
  [FOREST_AT, { forest: 'summer' }],
  [CABIN_AT, { cabin: 'summer' }],
  [FLOOR_AT, { floor: 'summer', amplifiers: 'one' }],
  [SNOWMAN_AT, { snowman: 'summer', drums: 'cymbals' }],
  [LANTERNS_AT, { hasLanterns: true }],
];

let look = winter;
const thaw = steps.map(([at, changes]) => {
  look = change(look, changes);
  return { at, look };
});

export const MIDSUMMER: Transformation = {
  name: 'midsummer',
  startLook: winter,
  changes: [...thaw, { at: MUSIC_AT, look: SUMMER }],
  musicAt: MUSIC_AT,
  beatsPerSecond: BEATS_PER_SECOND,
  logoAt: 13.2,
  finaleAt: 15,
  darknessAt: () => 0,
  shakeAt: (time) => {
    const shocks = [ICE_BREAKS_AT, ...DRUM_HITS].map((at, index) => {
      const progress = (time - at) / (index === 0 ? SHAKE_SECONDS : SHAKE_SECONDS / 3);
      const strength = index === 0 ? 1 : 0.3;
      return progress >= 0 && progress < 1 ? strength * (1 - progress) : 0;
    });
    return Math.max(...shocks);
  },
  starFlightAt: (time) =>
    easeInOut((time - STAR_FLIGHT.from) / (STAR_FLIGHT.to - STAR_FLIGHT.from)),
};
