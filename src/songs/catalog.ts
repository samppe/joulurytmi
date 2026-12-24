/** Every song of the game in playing order, for the song menu. */
import { songs } from './index.ts';
import { metalSongs } from './metal/index.ts';

export interface CatalogSong {
  readonly title: string;
  readonly isMetal: boolean;
  /** The number of the round where the song is played, see Game.ts. */
  readonly round: number;
}

/** The transformation takes place between the sung songs and the two-button songs. */
export const TRANSFORMATION_ROUND = songs.length + 1;

export const catalog: readonly CatalogSong[] = [
  ...songs.map(({ title }, index) => ({ title, isMetal: false, round: index + 1 })),
  ...metalSongs.map(({ title }, index) => ({
    title,
    isMetal: true,
    round: TRANSFORMATION_ROUND + index + 1,
  })),
];
