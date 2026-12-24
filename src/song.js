// Kappaleen rakenne. Yksi tahti = 16 askelta. Jokainen säe: tahti pukkia, tahti pelaajaa.
export const INTRO = 64;       // 4 tahtia
export const PHRASE = 32;
const LINES = [
  ['HO HO HO', [0, 4, 8]],
  ['HY.VÄÄ JOU.LUA', [0, 4, 8, 12]],
  ['TÄH.TI LOIS.TAA', [0, 4, 8, 12]],
  ['JOU.LU KUU.SI', [0, 4, 8, 10]],
  ['KEL.LOT SOI.VAT', [0, 4, 6, 8]],
  ['GLÖ.GI GLÖ.GI KUU.MAA', [0, 2, 4, 6, 8, 12]],
  ['PI.PA.RI TUOK.SUU', [0, 4, 6, 8, 12]],
  ['HO HO HO HO HO HO', [0, 2, 4, 8, 10, 12]],
  ['TONT.TU TANS.SII TAAS', [0, 2, 4, 8, 12]],
  ['LU.MI SA.TAA', [0, 4, 6, 10]],
  ['RII.SI PUU.ROA', [0, 4, 6, 10]],
  ['PA.KET.TI PA.KET.TI', [0, 2, 4, 8, 10, 12]],
  ['PET.TE.RI PU.NA.KUO.NO', [0, 2, 4, 8, 10, 12, 14]],
  ['TUI.KI TUI.KI TÄH.TI', [0, 2, 4, 6, 8, 12]],
  ['HO HO HO HO HO', [0, 4, 6, 10, 12]],
  ['HY.VÄÄ JOU.LUA KAI.KIL.LE', [0, 2, 4, 6, 8, 10, 12]],
];
export const PHRASES = LINES.map(([txt, steps]) => {
  const words = txt.split(' ').map((w) => w.split('.'));
  return { words, syl: words.flat(), steps };
});
export const END = INTRO + PHRASES.length * PHRASE;

const ROOT = { C: 0, F: 5, G: 7, D: 2 };
const CHORDS = 'CCCCFCDGCCCCFCGC';
export const chordAt = (step) => ROOT[CHORDS[(((step >> 4) % 16) + 16) % 16]];
/** Laulusävel: soinnun sävelistä, i = monesko tavu. */
export const pitch = (step, i) => 48 + chordAt(step) - (chordAt(step) > 5 ? 12 : 0) + [0, 4, 7, 4, 0, 7, 12][i % 7];

// Kulkuset (James Pierpont, 1857; vapaa sävelmä): [askel, midi] per tahti
const E = 76, F = 77, G = 79, C = 72, D = 74;
export const MELODY = [
  [[0, E], [4, E], [8, E]], [[0, E], [4, E], [8, E]], [[0, E], [4, G], [8, C], [14, D]], [[0, E]],
  [[0, F], [4, F], [8, F], [14, F]], [[0, F], [4, E], [8, E], [12, E], [14, E]], [[0, E], [4, D], [8, D], [12, E]], [[0, D], [8, G]],
  [[0, E], [4, E], [8, E]], [[0, E], [4, E], [8, E]], [[0, E], [4, G], [8, C], [14, D]], [[0, E]],
  [[0, F], [4, F], [8, F], [14, F]], [[0, F], [4, E], [8, E], [12, E], [14, E]], [[0, G], [4, G], [8, F], [12, D]], [[0, C]],
];
