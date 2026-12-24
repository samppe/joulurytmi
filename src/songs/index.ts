/** The songs in playing order. Each round plays the next one, starting over after the last. */
import type { Song } from '../song/Song.ts';
import { cycle } from '../song/structure.ts';
import { TEMPO } from '../config.ts';
import { kulkuset } from './kulkuset.ts';

export const songs: readonly Song[] = [kulkuset];

export const songForRound = (round: number, playlist = songs): Song => cycle(playlist, round - 1);

export const tempoForRound = (song: Song, round: number): number =>
  Math.min(song.tempo + (round - 1) * TEMPO.increasePerRound, TEMPO.max);
