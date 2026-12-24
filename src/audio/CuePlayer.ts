/** Plays a list of sounds at the right moments, optionally again and again. */
import type { AudioEngine } from './AudioEngine.ts';
import type { SongClock } from './SongClock.ts';

/** Sounds are handed to the browser this much in advance, which keeps the timing exact. */
const LOOKAHEAD_SECONDS = 0.18;
const LATE_LIMIT_SECONDS = 0.02;

export interface Cue {
  /** Seconds from the start of the song or the scene. */
  readonly time: number;
  play(audioTime: number): void;
}

export class CuePlayer {
  private readonly engine: AudioEngine;
  private readonly clock: SongClock;
  private readonly cues: readonly Cue[];
  private readonly loopSeconds: number | null;
  private nextCue = 0;
  /** Grows on every round of the loop. */
  private loopStart = 0;

  /** @param loopSeconds the length of the part that is repeated, if it is */
  constructor(
    engine: AudioEngine,
    clock: SongClock,
    cues: readonly Cue[],
    loopSeconds: number | null = null,
  ) {
    this.engine = engine;
    this.clock = clock;
    this.cues = cues.toSorted((a, b) => a.time - b.time);
    this.loopSeconds = loopSeconds;
  }

  /** @param time where to begin */
  start(time: number) {
    this.nextCue = 0;
    this.loopStart = 0;
    while (this.next && this.next.time < time) this.advance();
  }

  /** Call often. Schedules the sounds that are about to be heard. */
  scheduleUpcomingSounds() {
    if (!this.engine.isRunning) return;
    for (let cue = this.next; cue; cue = this.next) {
      const audioTime = this.clock.startTime + cue.time;
      if (audioTime > this.engine.now + LOOKAHEAD_SECONDS) return;
      // Sounds missed while the page was in the background are skipped, not played all at once.
      if (audioTime > this.engine.now - LATE_LIMIT_SECONDS) cue.play(audioTime);
      this.advance();
    }
  }

  private get next(): Cue | null {
    const cue = this.cues[this.nextCue];
    return cue ? { time: cue.time + this.loopStart, play: cue.play } : null;
  }

  private advance() {
    this.nextCue++;
    if (this.loopSeconds === null || this.nextCue < this.cues.length) return;
    this.nextCue = 0;
    this.loopStart += this.loopSeconds;
  }
}
