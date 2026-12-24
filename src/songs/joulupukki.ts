/**
 * Joulupukki, joulupukki by P. J. Hannikainen, 1854–1924 (public domain), new lyrics.
 * The original is in 3/4 time. Here every bar has a fourth beat, during which the singers breathe.
 */
import { defineSong, phrase } from '../song/Song.ts';

export const joulupukki = defineSong({
  title: 'Joulupukki, joulupukki',
  tempo: 104,
  singsMelody: true,
  // One bar per phrase. The last four bars repeat bars 5–8 as an ending.
  chords: 'G C D G  Em C Am-D G  G Am D G  Em C Am-D G',
  melody: [
    'G5 .  A5 .   B5 .  .  .   G5 .  .  .   .  .  .  .',
    'E5 .  F#5 .  G5 .  .  .   E5 .  .  .   .  .  .  .',
    'D5 .  D5 .   E5 .  .  .   F#5 . .  .   .  .  .  .',
    'G5 .  F#5 .  E5 .  .  .   D5 .  .  .   .  .  .  .',
    'G5 .  A5 .   B5 .  .  .   G5 .  .  .   .  .  .  .',
    'E5 .  F#5 .  G5 .  .  .   E5 .  .  .   .  .  .  .',
    'C6 .  B5 .   A5 .  G5 .   F#5 . D5 .   .  .  .  .',
    'G5 .  .  .   G5 .  .  .   .  .  .  .   .  .  .  .',
    'B5 .  C6 .   D6 .  .  .   B5 .  .  .   .  .  .  .',
    'C6 .  B5 .   C6 .  .  .   A5 .  .  .   .  .  .  .',
    'A5 .  B5 .   C6 .  .  .   A5 .  .  .   .  .  .  .',
    'B5 .  A5 .   B5 .  .  .   G5 .  .  .   .  .  .  .',
    'G5 .  A5 .   B5 .  .  .   G5 .  .  .   .  .  .  .',
    'E5 .  F#5 .  G5 .  .  .   E5 .  .  .   .  .  .  .',
    'C6 .  B5 .   A5 .  G5 .   F#5 . D5 .   .  .  .  .',
    'G5 .  .  .   G5 .  .  .   .  .  .  .   .  .  .  .',
  ],
  // prettier-ignore
  phrases: [
    phrase('JOU-LU-PUK-KI',             'x.x. x... x... ....'),
    phrase('MIS-SÄ VII-VYT',            'x.x. x... x... ....'),
    phrase('PO-ROT KUOR-SAA',           'x.x. x... x... ....'),
    phrase('RE-KI JU-MIS-SA',           'x.x. x... x... x...'),
    phrase('TONT-TU TYÖN-TÄÄ',          'x.x. x... x... ....'),
    phrase('PUK-KI OH-JAA',             'x.x. x... x... ....'),
    phrase('KOH-TA PÄÄS-TÄÄN MAT-KAAN', 'x.x. x.x. x.x. ....'),
    phrase('HEI HEI HEI',               'x... x... x... ....'),
    phrase('PUU-RO KIE-HUU',            'x.x. x... x... ....'),
    phrase('KAH-VI-KIN TUOK-SUU',       'x.x. x... x... x...'),
    phrase('SUK-KA PUUT-TUU',           'x.x. x... x... ....'),
    phrase('KIS-SA VEI SEN',            'x.x. x... x... ....'),
    phrase('JOU-LU-PUK-KI',             'x.x. x... x... ....'),
    phrase('TU-LE SI-SÄÄN',             'x.x. x... x... ....'),
    phrase('LAU-LE-TAAN JA TANS-SI-TAAN', 'x.x. x.x. x.x. x...'),
    phrase('HO HO HO',                  'x... x... x... ....'),
  ],
});
