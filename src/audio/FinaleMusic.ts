/**
 * The sound of the transformation: wind in the dark, a count-in and an endless black metal riff.
 * The riff is Jingle Bells in a minor key. It has its own timing and does not use the format of
 * the playable songs.
 */
import { cycle } from '../song/structure.ts';
import { BEATS_PER_SECOND, METAL_AT, STICK_HITS } from '../story/transformation.ts';
import type { AudioEngine } from './AudioEngine.ts';
import { Guitar } from './Guitar.ts';
import type { Instruments } from './Instruments.ts';
import type { SongClock } from './SongClock.ts';

const LOOKAHEAD_SECONDS = 0.18;
const LATE_LIMIT_SECONDS = 0.02;
const STEP_SECONDS = 1 / BEATS_PER_SECOND / 4;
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

interface Cue {
  readonly time: number;
  play(audioTime: number): void;
}

export class FinaleMusic {
  private readonly engine: AudioEngine;
  private readonly clock: SongClock;
  private readonly instruments: Instruments;
  private readonly openingCues: readonly Cue[];
  /** Null until the music starts. */
  private leadGuitar: Guitar | null = null;
  private nextCue = 0;
  private nextStep = 0;

  constructor(engine: AudioEngine, clock: SongClock, instruments: Instruments) {
    this.engine = engine;
    this.clock = clock;
    this.instruments = instruments;
    this.openingCues = [
      { time: 0.1, play: (time) => instruments.wind(time, 420, 3) },
      { time: 1.8, play: (time) => instruments.wind(time, 640, 3.4) },
      ...STICK_HITS.map((time) => ({ time, play: (at: number) => instruments.stickClick(at) })),
    ];
  }

  /** @param startTime where to begin, in seconds from the start of the transformation */
  start(startTime: number) {
    const setup = { pan: 0, volume: 0.16, detune: 0 };
    this.leadGuitar = new Guitar(this.engine, setup, this.engine.outputGain(true));
    this.nextCue = this.openingCues.filter((cue) => cue.time < startTime).length;
    this.nextStep = Math.max(0, Math.ceil((startTime - METAL_AT) / STEP_SECONDS));
  }

  /** Call often. Schedules the sounds that are about to be heard. */
  scheduleUpcomingSounds() {
    if (!this.leadGuitar || !this.engine.isRunning) return;
    const isSoon = (time: number) =>
      this.clock.startTime + time < this.engine.now + LOOKAHEAD_SECONDS;
    const playUnlessLate = (time: number, play: (audioTime: number) => void) => {
      const audioTime = this.clock.startTime + time;
      if (audioTime > this.engine.now - LATE_LIMIT_SECONDS) play(audioTime);
    };

    while (this.nextCue < this.openingCues.length && isSoon(this.openingCues[this.nextCue].time)) {
      const cue = this.openingCues[this.nextCue++];
      playUnlessLate(cue.time, cue.play);
    }
    while (isSoon(METAL_AT + this.nextStep * STEP_SECONDS)) {
      const step = this.nextStep++;
      playUnlessLate(METAL_AT + step * STEP_SECONDS, (time) => this.playRiff(step, time));
    }
  }

  private playRiff(step: number, time: number) {
    const bar = Math.floor(step / STEPS_PER_BAR);
    const stepInBar = step % STEPS_PER_BAR;

    // Every note of the melody is picked again on every step.
    const eighths = cycle(MELODY, bar).slice(0, Math.floor(stepInBar / 2) + 1);
    const note = eighths.findLast((midi) => midi > 0)!;
    this.leadGuitar!.playNote(time, note, STEP_SECONDS);

    const root = cycle(CHORD_ROOTS, bar);
    if (stepInBar % 8 === 0) {
      this.instruments.powerChord(time, root, STEP_SECONDS * 8, 0.18);
    }
    if (stepInBar % 2 === 0) this.instruments.bass(time, root, STEP_SECONDS * 1.7);

    this.instruments.metalKick(time);
    if (stepInBar % 4 === 2) this.instruments.snare(time, 0.8);
    if (stepInBar % 4 === 0) this.instruments.sleighBells(time, 0.12);
    if (step % (4 * STEPS_PER_BAR) === 0) this.instruments.crash(time, 0.28);
  }
}
