/** The two-button songs, in playing order. */
import type { MetalSong } from '../../song/MetalSong.ts';
import { kaamos } from './kaamos.ts';
import { talvimyrsky } from './talvimyrsky.ts';
import { vuorenpeikko } from './vuorenpeikko.ts';

export const metalSongs: readonly MetalSong[] = [vuorenpeikko, talvimyrsky, kaamos];
