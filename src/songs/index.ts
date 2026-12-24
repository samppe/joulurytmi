/** The songs in playing order. Each round plays the next one, starting over after the last. */
import type { Song } from '../song/Song.ts';
import { cycle } from '../song/structure.ts';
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

/** The same songs, but beginning from the given one: 1 is the first. */
export const playlistFrom = (songNumber: number): readonly Song[] => {
  const index = Math.max(0, songNumber - 1) % songs.length;
  return [...songs.slice(index), ...songs.slice(0, index)];
};

export const songForRound = (round: number, playlist = songs): Song => cycle(playlist, round - 1);

export const tempoForRound = (song: Song, round: number): number =>
  Math.min(song.tempo + (round - 1) * TEMPO.increasePerRound, TEMPO.max);
