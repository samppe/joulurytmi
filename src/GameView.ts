/** A read-only picture of the game for drawing the HUD. */
import type { MetalRound } from './rules/MetalRound.ts';
import type { SongRecord } from './Progress.ts';
import type { RhythmRound } from './rules/RhythmRound.ts';

export type GameState =
  'title' | 'menu' | 'loading' | 'playing' | 'paused' | 'result' | 'transformation' | 'finale';

/** A two-button song that is being played. */
export interface MetalView {
  readonly round: Readonly<MetalRound>;
  /** Seconds from the start of the song. */
  readonly time: number;
  /** 1 is the first one. */
  readonly songNumber: number;
  readonly songCount: number;
}

export interface MenuSong {
  readonly title: string;
  readonly isMetal: boolean;
  readonly isUnlocked: boolean;
  readonly record: SongRecord;
}

export interface MenuView {
  readonly songs: readonly MenuSong[];
  readonly selectedIndex: number;
}

/** How a finished song went. */
export interface ResultView {
  readonly stars: number;
  readonly highScore: number;
  readonly isNewRecord: boolean;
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
  /** Null except when the songs are listed. */
  readonly menu: MenuView | null;
  /** Null except after a song. */
  readonly result: ResultView | null;
  /**
   * False for a moment after a round, so that a late tap does not skip the result. While loading,
   * true means that the sound has not started and needs another tap.
   */
  readonly canContinue: boolean;
}
