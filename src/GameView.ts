/** A read-only picture of the game for drawing the HUD. */
import type { MetalRound } from './rules/MetalRound.ts';
import type { RhythmRound } from './rules/RhythmRound.ts';

export type GameState =
  'title' | 'loading' | 'playing' | 'paused' | 'result' | 'transformation' | 'finale';

/** A two-button song that is being played. */
export interface MetalView {
  readonly round: Readonly<MetalRound>;
  /** Seconds from the start of the song. */
  readonly time: number;
  /** 1 is the first one. */
  readonly songNumber: number;
  readonly songCount: number;
}

export interface GameView {
  readonly state: GameState;
  /** Running time for animations. */
  readonly seconds: number;
  readonly roundNumber: number;
  /** Null before the first round. */
  readonly round: Readonly<RhythmRound> | null;
  /** Position in the song, in steps. */
  readonly step: number;
  /** Seconds from the start of the transformation, null before it. */
  readonly transformationTime: number | null;
  readonly isLastSong: boolean;
  /** Null during the sung songs and the transformation. */
  readonly metal: MetalView | null;
  readonly highScore: number;
  /** False for a moment after a round, so that a late tap does not skip the result. */
  readonly canContinue: boolean;
}
