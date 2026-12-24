/** The program of the whole show in playing order: chapters of songs and what is between them. */
import type { MetalSong } from '../song/MetalSong.ts';
import type { Song } from '../song/Song.ts';
import type { StrumSong } from '../song/StrumSong.ts';
import { BLACK_METAL } from '../story/blackMetal.ts';
import { MIDSUMMER } from '../story/midsummer.ts';
import type { Transformation } from '../story/transformation.ts';
import { songs } from './index.ts';
import { metalSongs } from './metal/index.ts';
import { summerSongs } from './summer/index.ts';

export type Chapter = 'christmas' | 'metal' | 'summer';

export type Act =
  | { readonly kind: 'sung'; readonly song: Song }
  | { readonly kind: 'metal'; readonly song: MetalSong }
  | { readonly kind: 'strum'; readonly song: StrumSong }
  | { readonly kind: 'transformation'; readonly transformation: Transformation };

export interface CatalogSong {
  readonly title: string;
  readonly chapter: Chapter;
  /** The number of the round where the song is played. */
  readonly round: number;
  /** 1 is the first one of the chapter. */
  readonly number: number;
}

/** Winning a song leads to the next act. Round 1 is the first one. */
export const program: readonly Act[] = [
  ...songs.map((song): Act => ({ kind: 'sung', song })),
  { kind: 'transformation', transformation: BLACK_METAL },
  ...metalSongs.map((song): Act => ({ kind: 'metal', song })),
  { kind: 'transformation', transformation: MIDSUMMER },
  ...summerSongs.map((song): Act => ({ kind: 'strum', song })),
];

/** The songs of each chapter, for the song menu. */
export const chapters: Readonly<Record<Chapter, readonly { title: string }[]>> = {
  christmas: songs,
  metal: metalSongs,
  summer: summerSongs,
};

/** Every song without the transformations. */
export const catalog: readonly CatalogSong[] = Object.entries(chapters).flatMap(
  ([chapter, songsOfChapter]) =>
    songsOfChapter.map(({ title }, index) => ({
      title,
      chapter: chapter as Chapter,
      round: program.findIndex((act) => 'song' in act && act.song.title === title) + 1,
      number: index + 1,
    })),
);
