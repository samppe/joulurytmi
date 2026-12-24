/** The songs in playing order. Winning a round leads to the next one. */
import type { Song } from '../song/Song.ts';
import { TEMPO } from '../config.ts';
import { joulupukki } from './joulupukki.ts';
import { joulupuu } from './joulupuu.ts';
import { joulusauna } from './joulusauna.ts';
import { kulkuset } from './kulkuset.ts';
import { tonttujenJouluyo } from './tonttujenJouluyo.ts';

export const songs: readonly Song[] = [
  kulkuset,
  joulupuu,
  joulupukki,
  tonttujenJouluyo,
  joulusauna,
];

/** @param round 1 plays the first song */
export const songForRound = (round: number, playlist = songs): Song => playlist[round - 1];

export const tempoForRound = (song: Song, round: number): number =>
  Math.min(song.tempo + (round - 1) * TEMPO.increasePerRound, TEMPO.max);
