/** Every text the player sees, except the lyrics, which belong to the songs. */
import type { Accuracy, PhraseRating } from '../rules/types.ts';
import type { Chapter } from '../songs/catalog.ts';
import type { Transformation } from '../story/transformation.ts';

export const TEXTS = {
  title: ['JOULU', 'RYTMI'],
  instructions: ['KUUNTELE PUKKIA,', 'TOISTA RYTMI NAPAUTTAMALLA!'],
  chooseSong: 'VALITSE BIISI',
  songMenu: 'BIISIT',
  lockedSong: '???',
  tapToStart: 'NAPAUTA RUUTUA',
  introInstructions: ['KUUNTELE PUKKIA,', 'SITTEN SINÄ!'],
  yourTurn: 'SINÄ!',
  paused: 'TAUKO',
  tapToContinue: 'NAPAUTA JATKAAKSESI',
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
  tryAgain: 'YRITÄ UUDESTAAN',
  strayTap: 'OHI!',
  wrongChord: 'SOINTU!',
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

/** What is different from now on. */
export const NEW_INSTRUCTIONS: Record<Transformation['name'], readonly [string, string]> = {
  blackMetal: ['KAKSI NAPPIA!', 'PAINA, KUN NUOTTI OSUU NAPPIIN'],
  midsummer: ['PYYHKÄISE KIELIÄ!', 'NUOLEN SUUNTAAN, KUN SE OSUU KIELIIN'],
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
