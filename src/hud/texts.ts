/** Every text the player sees, except the lyrics, which belong to the songs. */
import type { Accuracy, PhraseRating } from '../rules/types.ts';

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
  afterLastSong: 'JATKA',
  grandFinale: 'RASKASTA JOULUA!',
  metalInstructions: ['KAKSI NAPPIA!', 'PAINA, KUN NUOTTI OSUU NAPPIIN'],
  metalWin: 'TALVI ON MEIDÄN!',
  metalPerfectWin: 'TÄYDELLISTÄ TUHOA!',
  metalLoss: 'VOIMAT LOPPUIVAT',
  nextMetalSong: 'SEURAAVA BIISI',
  backToTitle: 'ALKUUN',
  energy: 'VOIMA',
  tryAgain: 'YRITÄ UUDESTAAN',
  strayTap: 'OHI!',

  round: (round: number) => `KIERROS ${round}`,
  metalSong: (number: number, count: number) => `HEVI ${number}/${count}`,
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
