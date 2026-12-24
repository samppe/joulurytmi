/**
 * Tells which moment of the song the player is hearing right now.
 *
 * AudioContext.currentTime moves in coarse jumps, so the clock runs on performance.now() and is
 * slowly pulled towards the audio time.
 */
import type { AudioEngine } from './AudioEngine.ts';

const LEAD_IN_SECONDS = 0.25;
/** Larger differences are corrected at once, for example when the audio device changes. */
const MAX_DRIFT_SECONDS = 0.06;
const CORRECTION_PER_READING = 0.05;
/** Starting an audio device may take a while, so shorter halts are normal. */
const STUCK_AFTER_SECONDS = 1;

export class SongClock {
  /** Audio time of the song's first step. In the past if the song was started midway. */
  startTime = 0;
  private readonly engine: AudioEngine;
  private offset: number | null = null;
  private lastAudioTime = 0;
  private lastMovedAt = 0;

  constructor(engine: AudioEngine) {
    this.engine = engine;
  }

  /** @param songTime where to begin, in seconds from the start of the song */
  start(songTime: number) {
    this.startTime = this.engine.now + LEAD_IN_SECONDS - songTime;
    this.offset = null;
    this.lastAudioTime = this.engine.now;
    this.lastMovedAt = performance.now();
  }

  /** True when the audio time has stopped, although the browser claims to be playing. */
  isStuck(): boolean {
    if (this.engine.now !== this.lastAudioTime) {
      this.lastAudioTime = this.engine.now;
      this.lastMovedAt = performance.now();
    }
    return performance.now() - this.lastMovedAt > STUCK_AFTER_SECONDS * 1000;
  }

  /** Song time in seconds at the given performance.now() moment. */
  songTimeAt(timestamp: number): number {
    const measured = this.engine.now - this.engine.latency - performance.now() / 1000;
    if (this.offset === null || Math.abs(measured - this.offset) > MAX_DRIFT_SECONDS) {
      this.offset = measured;
    } else {
      this.offset += (measured - this.offset) * CORRECTION_PER_READING;
    }
    return timestamp / 1000 + this.offset - this.startTime;
  }
}
