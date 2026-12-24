/** The sound of a transformation: noises on the way and then music that never ends. */
import type { Transformation } from '../story/transformation.ts';
import type { AudioEngine } from './AudioEngine.ts';
import { blackMetalScore } from './blackMetalScore.ts';
import { CuePlayer, type Cue } from './CuePlayer.ts';
import type { Instruments } from './Instruments.ts';
import { midsummerScore } from './midsummerScore.ts';
import type { SongClock } from './SongClock.ts';

/** Times are in seconds from the start of the transformation. */
export interface Score {
  readonly opening: readonly Cue[];
  readonly loop: readonly Cue[];
  readonly loopSeconds: number;
}

const SCORES: Record<
  Transformation['name'],
  (engine: AudioEngine, instruments: Instruments) => Score
> = { blackMetal: blackMetalScore, midsummer: midsummerScore };

export class TransformationMusic {
  private readonly players: readonly CuePlayer[];

  constructor(
    engine: AudioEngine,
    clock: SongClock,
    instruments: Instruments,
    { name }: Transformation,
  ) {
    const { opening, loop, loopSeconds } = SCORES[name](engine, instruments);
    this.players = [
      new CuePlayer(engine, clock, opening),
      new CuePlayer(engine, clock, loop, loopSeconds),
    ];
  }

  start(time: number) {
    for (const player of this.players) player.start(time);
  }

  scheduleUpcomingSounds() {
    for (const player of this.players) player.scheduleUpcomingSounds();
  }
}
