/** Every text the player sees, except the lyrics, which belong to the songs. */
import type { Accuracy, PhraseRating } from '../rules/types.ts';

export const TEXTS = {
  title: ['JOULU', 'RYTMI'],
  instructions: ['KUUNTELE PUKKIA,', 'TOISTA RYTMI NAPAUTTAMALLA!'],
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
  toBeContinued: 'JATKUU...',
  tryAgain: 'YRITÄ UUDESTAAN',
  strayTap: 'OHI!',

  round: (round: number) => `KIERROS ${round}`,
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
