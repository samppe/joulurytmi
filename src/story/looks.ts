/**
 * How the show turns from Christmas into black metal and then into midsummer: what everybody looks
 * and sounds like during each song. This is only data. Move a hint to another song by moving its line.
 */

export type Outfit = 'christmas' | 'metal' | 'summer';

export interface Sound {
  /** 0 is a light toy drum, 1 a heavy bass drum. */
  readonly drumWeight: number;
  /** Volumes from 0 to 1. */
  readonly bassDistortion: number;
  readonly finalChordGuitar: number;
  /** A distorted guitar plays along with the bass. */
  readonly rhythmGuitar: number;
  /** Fast bass drum at the end of every phrase. */
  readonly doubleKick: boolean;
}

export type Sky =
  | 'christmas'
  | 'cold'
  | 'metal'
  | 'aurora'
  | 'polarNight'
  | 'frozenHell'
  | 'party'
  | 'stillness'
  | 'dawn'
  | 'thaw'
  | 'midsummer'
  | 'sunset';

export interface Look {
  readonly santa: Outfit;
  readonly sunglasses: boolean;
  readonly santaInstrument: 'microphone' | 'bass' | 'accordion';
  readonly elf: Outfit;
  readonly elfInstrument: 'microphone' | 'guitar';
  readonly snowman: 'christmas' | 'sticks' | 'spikes' | 'metal' | 'summer';
  readonly drums: 'none' | 'basic' | 'cymbals' | 'full';
  readonly tree: 'gold' | 'chains' | 'paint' | 'metal' | 'bonfire';
  readonly amplifiers: 'none' | 'one' | 'wall';
  readonly ground: Outfit;
  readonly forest: Outfit;
  readonly cabin: Outfit;
  /** What the characters stand on. */
  readonly floor: Outfit;
  readonly hasLake: boolean;
  readonly hasLanterns: boolean;
  readonly sky: Sky;
  /** The band's songs have no star or colorful confetti, and need room for the buttons. */
  readonly isConcert: boolean;
  /** The star shines again and every hit throws confetti. */
  readonly isParty: boolean;
  /** The star flashes in icy blue once when the song ends. */
  readonly starGlint: boolean;
  readonly sound: Sound;
}

const landscape = (outfit: Outfit) => ({
  ground: outfit,
  forest: outfit,
  cabin: outfit,
  floor: outfit,
});

export const CHRISTMAS: Look = {
  santa: 'christmas',
  sunglasses: false,
  santaInstrument: 'microphone',
  elf: 'christmas',
  elfInstrument: 'microphone',
  snowman: 'christmas',
  drums: 'none',
  tree: 'gold',
  amplifiers: 'none',
  ...landscape('christmas'),
  hasLake: false,
  hasLanterns: false,
  sky: 'christmas',
  isConcert: false,
  isParty: false,
  starGlint: false,
  sound: {
    drumWeight: 0,
    bassDistortion: 0,
    finalChordGuitar: 0,
    rhythmGuitar: 0,
    doubleKick: false,
  },
};

interface SongLooks {
  readonly start: Look;
  /** From the fifth phrase on. */
  readonly later: Look;
}

/** The main hint of a song appears when this phrase begins. */
export const MAIN_HINT_PHRASE = 4;

export const change = (look: Look, changes: Partial<Look>, sound: Partial<Sound> = {}): Look => ({
  ...look,
  ...changes,
  sound: { ...look.sound, ...sound },
});

const song1 = change(CHRISTMAS, { starGlint: true }, { finalChordGuitar: 0.25 });

const song2 = change(song1, { starGlint: false }, { drumWeight: 0.4 });
const song2Later = change(song2, { snowman: 'sticks', drums: 'basic' });

const song3 = change(song2Later, { tree: 'chains' }, { finalChordGuitar: 0.6, drumWeight: 0.5 });
const song3Later = change(song3, { sunglasses: true });

const song4 = change(
  song3Later,
  { snowman: 'spikes', drums: 'cymbals', amplifiers: 'one' },
  { finalChordGuitar: 0.8 },
);
const song4Later = change(song4, { santaInstrument: 'bass' }, { bassDistortion: 0.5 });

const song5 = change(song4Later, { tree: 'paint', sky: 'cold' }, { drumWeight: 0.8 });
const song5Later = change(
  song5,
  { elfInstrument: 'guitar' },
  { finalChordGuitar: 1, rhythmGuitar: 0.6, doubleKick: true },
);

/** One entry per song, in playing order. */
export const SONG_LOOKS: readonly SongLooks[] = [
  { start: song1, later: song1 },
  { start: song2, later: song2Later },
  { start: song3, later: song3Later },
  { start: song4, later: song4Later },
  { start: song5, later: song5Later },
];

/** After the last song everything has changed. */
export const METAL: Look = change(
  song5Later,
  {
    santa: 'metal',
    sunglasses: false,
    elf: 'metal',
    snowman: 'metal',
    drums: 'full',
    tree: 'metal',
    amplifiers: 'wall',
    ...landscape('metal'),
    sky: 'metal',
  },
  { drumWeight: 1, bassDistortion: 1, rhythmGuitar: 1 },
);

const concert = change(METAL, { isConcert: true });

/** The looks of the two-button songs, in playing order. */
export const METAL_SONG_LOOKS: readonly Look[] = [
  change(concert, { sky: 'aurora' }),
  concert,
  change(concert, { sky: 'polarNight' }),
  change(concert, { sky: 'frozenHell' }),
  change(concert, { sky: 'party', isParty: true }),
];

/** The snow has melted and the band plays at a midsummer dance. */
export const SUMMER: Look = change(concert, {
  santa: 'summer',
  santaInstrument: 'accordion',
  elf: 'summer',
  snowman: 'summer',
  drums: 'cymbals',
  tree: 'bonfire',
  amplifiers: 'one',
  ...landscape('summer'),
  hasLake: true,
  hasLanterns: true,
  sky: 'midsummer',
  isParty: true,
});

/** The looks of the strummed songs, in playing order. */
export const SUMMER_SONG_LOOKS: readonly Look[] = [SUMMER];

/** The last picture of the show. */
export const ENDING: Look = change(SUMMER, { sky: 'sunset', isConcert: false });

/**
 * @param songNumber 1 is the first song
 * @param phraseIndex negative during the intro
 * @param isRetry the player has already seen the hint of this song, so it stays visible
 */
export function lookDuring(songNumber: number, phraseIndex: number, isRetry: boolean): Look {
  const { start, later } = SONG_LOOKS[Math.min(songNumber, SONG_LOOKS.length) - 1];
  return isRetry || phraseIndex >= MAIN_HINT_PHRASE ? later : start;
}
