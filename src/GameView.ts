/** A read-only picture of the game for drawing the HUD. */
import type { Chapter } from './songs/catalog.ts';
import type { Transformation } from './story/transformation.ts';
import type { StrumRound } from './rules/StrumRound.ts';
import type { MetalRound } from './rules/MetalRound.ts';
import type { SongRecord } from './Progress.ts';
import type { RhythmRound } from './rules/RhythmRound.ts';

export type GameState =
  | 'title'
  | 'menu'
  | 'tutorial'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'result'
  | 'transformation'
  | 'finale'
  | 'ending';

/** One of the band's songs that is being played. */
export interface BandView {
  readonly round: Readonly<MetalRound> | Readonly<StrumRound>;
  /** Seconds from the start of the song. */
  readonly time: number;
  readonly chapter: Chapter;
  /** 1 is the first one of the chapter. */
  readonly songNumber: number;
  readonly songCount: number;
}

export interface MetalView extends BandView {
  readonly round: Readonly<MetalRound>;
}

export interface StrumView extends BandView {
  readonly round: Readonly<StrumRound>;
}

export interface MenuSong {
  readonly title: string;
  readonly chapter: Chapter;
  readonly number: number;
  readonly isUnlocked: boolean;
  readonly record: SongRecord;
}

export interface MenuView {
  readonly songs: readonly MenuSong[];
  readonly selectedIndex: number;
  /** The choice that is shown on the page of the metal songs. */
  readonly hasMetalVocals: boolean;
}

/** The end of the whole show. */
export interface EndingView {
  readonly stars: number;
  readonly maxStars: number;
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
  /** Null except during a transformation. */
  readonly transformation: Transformation | null;
  /** Seconds from the start of the transformation. */
  readonly transformationTime: number | null;
  /** A transformation comes after this song. */
  readonly isLastOfChapter: boolean;
  /** Null except during a two-button song. */
  readonly metal: MetalView | null;
  /** Null except during a strummed song. */
  readonly strum: StrumView | null;
  /** Null except when the songs are listed. */
  readonly menu: MenuView | null;
  /** Null except after a song. */
  readonly result: ResultView | null;
  /** Null except at the very end. */
  readonly ending: EndingView | null;
  /**
   * False for a moment after a round and in the tutorial and the ending, so that a late tap does not skip them. While loading,
   * true means that the sound has not started and needs another tap.
   */
  readonly canContinue: boolean;
}
