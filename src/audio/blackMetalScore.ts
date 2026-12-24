/**
 * Wind in the dark, a count-in and an endless black metal riff. The riff is Jingle Bells in a minor
 * key. It has its own timing and does not use the format of the playable songs.
 */
import { BLACK_METAL, STICK_HITS } from '../story/blackMetal.ts';
import type { AudioEngine } from './AudioEngine.ts';
import type { Cue } from './CuePlayer.ts';
import { Guitar } from './Guitar.ts';
import type { Instruments } from './Instruments.ts';
import type { Score } from './TransformationMusic.ts';

const STEP_SECONDS = 1 / BLACK_METAL.beatsPerSecond / 4;
const STEPS_PER_BAR = 16;

/** Eight bars of eighth notes in E minor. A zero continues the previous note. */
const MELODY = [
  [67, 0, 67, 0, 67, 0, 0, 0],
  [67, 0, 67, 0, 67, 0, 0, 0],
  [67, 0, 71, 0, 64, 0, 0, 66],
  [67, 0, 0, 0, 0, 0, 0, 0],
  [69, 0, 69, 0, 69, 0, 0, 69],
  [69, 0, 67, 0, 67, 0, 67, 67],
  [71, 0, 71, 0, 69, 0, 66, 0],
  [64, 0, 0, 0, 0, 0, 0, 0],
];
/** The lowest note of each bar's power chord. */
const CHORD_ROOTS = [40, 40, 36, 43, 45, 40, 47, 40];

export function blackMetalScore(engine: AudioEngine, instruments: Instruments): Score {
  const setup = { pan: 0, volume: 0.16, detune: 0 };
  const leadGuitar = new Guitar(engine, setup, engine.outputGain(true));

  const playStep = (step: number, time: number) => {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const stepInBar = step % STEPS_PER_BAR;

    // Every note of the melody is picked again on every step.
    const eighths = MELODY[bar].slice(0, Math.floor(stepInBar / 2) + 1);
    leadGuitar.playNote(
      time,
      eighths.findLast((midi) => midi > 0)!,
      STEP_SECONDS,
    );

    const root = CHORD_ROOTS[bar];
    if (stepInBar % 8 === 0) instruments.powerChord(time, root, STEP_SECONDS * 8, 0.18);
    if (stepInBar % 2 === 0) instruments.bass(time, root, STEP_SECONDS * 1.7);

    instruments.metalKick(time);
    if (stepInBar % 4 === 2) instruments.snare(time, 0.8);
    if (stepInBar % 4 === 0) instruments.sleighBells(time, 0.12);
    if (step % (4 * STEPS_PER_BAR) === 0) instruments.crash(time, 0.28);
  };

  const stepCount = MELODY.length * STEPS_PER_BAR;
  return {
    opening: [
      { time: 0.1, play: (time) => instruments.wind(time, 420, 3) },
      { time: 1.8, play: (time) => instruments.wind(time, 640, 3.4) },
      ...STICK_HITS.map((time): Cue => ({ time, play: (at) => instruments.stickClick(at) })),
    ],
    loop: Array.from({ length: stepCount }, (_, step) => ({
      time: BLACK_METAL.musicAt + step * STEP_SECONDS,
      play: (time: number) => playStep(step, time),
    })),
    loopSeconds: stepCount * STEP_SECONDS,
  };
}
