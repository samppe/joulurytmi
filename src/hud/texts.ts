/** Every text the player sees, except the lyrics, which belong to the songs. */
import type { InputDevice } from '../InputDevice.ts';
import type { Accuracy, PhraseRating } from '../rules/types.ts';
import type { Chapter } from '../songs/catalog.ts';
import type { Transformation } from '../story/transformation.ts';

export const TEXTS = {
  title: ['JOULU', 'RYTMI'],
  lockedSong: '???',
  introInstructions: ['KUUNTELE PUKKIA,', 'SITTEN SINÄ!'],
  yourTurn: 'SINÄ!',
  paused: 'TAUKO',
  perfectWin: 'TÄYDELLINEN JOULU!',
  win: 'JOULU PELASTETTU!',
  loss: 'KUUSI JÄI PIMEÄKSI',
  newRecord: 'UUSI ENNÄTYS!',
  nextRound: 'NOPEAMPI KIERROS',
  continue: 'JATKA',
  grandFinale: 'RASKASTA JOULUA!',
  nextSong: 'SEURAAVA BIISI',
  moreIsComing: ['LISÄÄ', 'TULOSSA!'],
  backToTitle: 'ALKUUN',
  energy: 'VOIMA',
  on: 'PÄÄLLÄ',
  off: 'POIS',
  tryAgain: 'YRITÄ UUDESTAAN',
  strayTap: 'OHI!',
  wrongChord: 'SOINTU!',
  round: (round: number) => `KIERROS ${round}`,
  songOfChapter: (chapter: Chapter, number: number, count: number) =>
    `${CHAPTER_NAMES[chapter]} ${number}/${count}`,
  totalStars: (stars: number, max: number) => `${stars}/${max}`,
  version: (version: string) => `V${version}`,
  // Rounded down, so that 95 % is shown only when it is enough for the third star.
  hits: (hits: number, total: number) =>
    `OSUMAT ${hits}/${total} - ${Math.floor((hits / total) * 100)}%`,
  longestCombo: (combo: number) => `PISIN PUTKI ${combo}`,
  multiplier: (multiplier: number) => `X${multiplier}`,
  combo: (combo: number) => `PUTKI ${combo}`,
  score: (score: number) => `PISTEET ${score}`,
  record: (score: number) => `ENNÄTYS ${score}`,
  ornaments: (earned: number, total: number) => `KORISTEITA ${earned}/${total}`,
  ornamentsNeeded: (needed: number) => ` - TARVITAAN ${needed}`,
};

export const CHAPTER_NAMES: Record<Chapter, string> = {
  christmas: 'JOULU',
  metal: 'HEVI',
  summer: 'JUHANNUS',
};

/** The headlines after a song. The Christmas songs have their own screen. */
export const BAND_RESULTS: Record<
  Exclude<Chapter, 'christmas'>,
  { win: string; perfectWin: string; loss: string }
> = {
  metal: {
    win: 'TALVI ON MEIDÄN!',
    perfectWin: 'TÄYDELLISTÄ TUHOA!',
    loss: 'VOIMAT LOPPUIVAT',
  },
  summer: {
    win: 'LAVA ON TULESSA!',
    perfectWin: 'TÄYDELLINEN JUHANNUS!',
    loss: 'HAITARI HYYTYI',
  },
};

/** The instructions depend on how the game is played. */
export interface ControlTexts {
  readonly instructions: readonly [string, string];
  /** More details in the beginning of the first songs. */
  readonly introDetails: readonly string[];
  /** What to do next, such as going to the next song. */
  readonly prompt: (action: string) => string;
  readonly start: string;
  readonly continue: string;
  readonly chooseSong: string;
  readonly songMenu: string;
  /** The switch in the song menu. */
  readonly metalVocals: string;
  /** What is different after a transformation. */
  readonly newInstructions: Record<Transformation['name'], readonly [string, string]>;
  readonly strumTutorial: readonly [string, string, string];
  readonly strumHints: Record<'down' | 'up' | 'chord', readonly [string, string]>;
  /** Shown on the buttons of the songs. */
  readonly keys: { left: string; right: string; first: string; second: string } | null;
}

export const CONTROLS: Record<InputDevice, ControlTexts> = {
  touch: {
    instructions: ['KUUNTELE PUKKIA,', 'TOISTA RYTMI NAPAUTTAMALLA!'],
    introDetails: [],
    prompt: (action) => action,
    start: 'NAPAUTA RUUTUA',
    continue: 'NAPAUTA JATKAAKSESI',
    chooseSong: 'VALITSE BIISI',
    songMenu: 'BIISIT',
    metalVocals: 'LAULU JA SANAT',
    newInstructions: {
      blackMetal: ['KAKSI NAPPIA!', 'PAINA, KUN NUOTTI OSUU NAPPIIN'],
      midsummer: ['PYYHKÄISE KIELIÄ!', 'NUOLEN SUUNTAAN, KUN SE OSUU KIELIIN'],
    },
    strumTutorial: [
      'RÄMPYTÄ MISSÄ VAIN!',
      'SORMI SAA LIUKUA KOKO RUUDULLA',
      'JUURI KUN NUOLI ON KIELILLÄ',
    ],
    strumHints: {
      down: ['PYYHKÄISE ALAS', 'MISSÄ VAIN RUUDULLA'],
      up: ['MYÖS YLÖS!', 'SEURAA NUOLIA'],
      chord: ['PIDÄ SOINTUA', 'VASEMMALLA PEUKALOLLA'],
    },
    keys: null,
  },
  keyboard: {
    instructions: ['KUUNTELE PUKKIA, TOISTA RYTMI', 'VÄLILYÖNNILLÄ, ENTERILLÄ TAI HIIRELLÄ'],
    introDetails: ['VÄLILYÖNTI, ENTER TAI HIIRI', 'TAUKO: ESC'],
    prompt: (action) => `VÄLILYÖNTI: ${action}`,
    start: 'PAINA VÄLILYÖNTIÄ',
    continue: 'JATKA VÄLILYÖNNILLÄ',
    chooseSong: 'VALITSE BIISI NUOLILLA',
    songMenu: 'BIISIT: B',
    metalVocals: 'LAULU JA SANAT: L',
    newInstructions: {
      blackMetal: ['KAKSI NÄPPÄINTÄ!', 'NUOLET ← JA → TAI KIRJAIMET F JA J'],
      midsummer: ['RÄMPYTÄ NUOLILLA!', '↓ JA ↑, KUN NUOLI OSUU KIELIIN'],
    },
    strumTutorial: [
      'RÄMPYTÄ NUOLILLA!',
      'PAINA ↓ TAI ↑ NUOLEN SUUNTAAN',
      'JUURI KUN NUOLI ON KIELILLÄ',
    ],
    strumHints: {
      down: ['PAINA ↓', 'KUN NUOLI ON KIELILLÄ'],
      up: ['MYÖS ↑', 'SEURAA NUOLIA'],
      chord: ['PIDÄ SOINTUA', 'NÄPPÄIMELLÄ D TAI F'],
    },
    keys: { left: '←', right: '→', first: 'D', second: 'F' },
  },
};

export const ACCURACY_TEXTS: Record<Accuracy, string> = {
  perfect: 'NAPPIIN!',
  early: 'AIKAISIN',
  late: 'MYÖHÄSSÄ',
};

export const RATING_TEXTS: Record<PhraseRating, string> = {
  flawless: 'TÄYDELLISTÄ!',
  passed: 'HYVÄ!',
  weak: 'HMM...',
  failed: 'VOI EI!',
};
