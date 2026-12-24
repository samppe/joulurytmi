/** The last guitar note howls, water drips, the ice breaks and a polka begins. */
import { harmonyA, harmonyD, ievanPolkka, partA, partD } from '../songs/summer/ievanPolkka.ts';
import { DRIPS, DRUM_HITS, DRUM_ROLL, ICE_BREAKS_AT, MIDSUMMER } from '../story/midsummer.ts';
import { defineStrumSong, type StrumSectionNotation } from '../song/StrumSong.ts';
import type { AudioEngine } from './AudioEngine.ts';
import type { Cue } from './CuePlayer.ts';
import { DanceBand } from './DanceBand.ts';
import type { Instruments } from './Instruments.ts';
import type { Score } from './TransformationMusic.ts';

const ROLL_HITS = 14;
/** Notes of a D minor chord, for the drops of water. */
const DRIP_NOTES = [86, 81, 89, 86, 93, 89, 86, 93, 98, 101];

const tempo = MIDSUMMER.beatsPerSecond * 60;
const dance: Pick<StrumSectionNotation, 'bars' | 'tempo' | 'drums' | 'strums'> = {
  bars: 4,
  tempo,
  drums: 'polka',
  strums: '..D...D...D...D.',
};
const POLKA = defineStrumSong({
  title: 'JUHANNUS',
  composer: ievanPolkka.composer,
  sections: [
    {
      ...dance,
      harmony: harmonyA,
      lead: partA,
    },
    {
      ...dance,
      harmony: harmonyD,
      lead: partD,
    },
  ],
});
/** The song format begins with a bar of clicks, which are not used here. */
const [COUNT_IN_SECONDS] = POLKA.stepTimes.slice(16);
const LOOP_SECONDS = POLKA.stepTimes.at(-1)! - COUNT_IN_SECONDS;

export function midsummerScore(engine: AudioEngine, instruments: Instruments): Score {
  const band = new DanceBand(engine, instruments);
  const rollSeconds = DRUM_ROLL.to - DRUM_ROLL.from;
  const opening: Cue[] = [
    // A fading howl of feedback.
    { time: 0.05, play: (time) => instruments.guitarNote(time, 76, 1.2, 0.1) },
    { time: 0.4, play: (time) => instruments.wind(time, 520, 2.6) },
    ...DRIPS.map((time, index) => ({
      time,
      play: (at: number) => instruments.drip(at, DRIP_NOTES[index]),
    })),
    { time: ICE_BREAKS_AT, play: (time) => instruments.iceCrack(time) },
    ...DRUM_HITS.map((time, index) => ({
      time,
      play: (at: number) => {
        instruments.kick(at, 1);
        instruments.snare(at, 0.7);
        instruments.bell(at, DRIP_NOTES[index] - 12, 0.16);
      },
    })),
    ...Array.from({ length: ROLL_HITS }, (_, index) => ({
      time: DRUM_ROLL.from + (index / ROLL_HITS) * rollSeconds,
      play: (at: number) => instruments.snare(at, 0.25 + (index / ROLL_HITS) * 0.6),
    })),
  ];
  const loop = band
    .cuesOf(POLKA)
    .filter(({ time }) => time >= COUNT_IN_SECONDS)
    .map(({ time, play }) => ({ time: time - COUNT_IN_SECONDS + MIDSUMMER.musicAt, play }));
  return { opening, loop, loopSeconds: LOOP_SECONDS };
}
