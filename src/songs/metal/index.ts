/** The two-button songs, in playing order. */
import type { MetalSong } from '../../song/MetalSong.ts';
import { helvetinPakkanen } from './helvetinPakkanen.ts';
import { kaamos } from './kaamos.ts';
import { sakkijarvenPolkka } from './sakkijarvenPolkka.ts';
import { talvimyrsky } from './talvimyrsky.ts';
import { vuorenpeikko } from './vuorenpeikko.ts';

export const metalSongs: readonly MetalSong[] = [
  vuorenpeikko,
  talvimyrsky,
  kaamos,
  helvetinPakkanen,
  sakkijarvenPolkka,
];
