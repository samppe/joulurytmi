/** Jingle Bells by James Pierpont, 1857 (public domain), with new call-and-response lyrics. */
import { defineSong, phrase } from '../song/Song.ts';

export const kulkuset = defineSong({
  title: 'Kulkuset',
  tempo: 96,
  // One chord per bar.
  chords: 'C C C C  F C D G  C C C C  F C G C',
  // One line per bar, sixteen steps. A dot continues the previous note.
  melody: [
    'E5 .  .  .   E5 .  .  .   E5 .  .  .   .  .  .  .',
    'E5 .  .  .   E5 .  .  .   E5 .  .  .   .  .  .  .',
    'E5 .  .  .   G5 .  .  .   C5 .  .  .   .  .  D5 .',
    'E5 .  .  .   .  .  .  .   .  .  .  .   .  .  .  .',
    'F5 .  .  .   F5 .  .  .   F5 .  .  .   .  .  F5 .',
    'F5 .  .  .   E5 .  .  .   E5 .  .  .   E5 .  E5 .',
    'E5 .  .  .   D5 .  .  .   D5 .  .  .   E5 .  .  .',
    'D5 .  .  .   .  .  .  .   G5 .  .  .   .  .  .  .',
    'E5 .  .  .   E5 .  .  .   E5 .  .  .   .  .  .  .',
    'E5 .  .  .   E5 .  .  .   E5 .  .  .   .  .  .  .',
    'E5 .  .  .   G5 .  .  .   C5 .  .  .   .  .  D5 .',
    'E5 .  .  .   .  .  .  .   .  .  .  .   .  .  .  .',
    'F5 .  .  .   F5 .  .  .   F5 .  .  .   .  .  F5 .',
    'F5 .  .  .   E5 .  .  .   E5 .  .  .   E5 .  E5 .',
    'G5 .  .  .   G5 .  .  .   F5 .  .  .   D5 .  .  .',
    'C5 .  .  .   .  .  .  .   .  .  .  .   .  .  .  .',
  ],
  // Hyphens separate syllables, x marks the step where each syllable is sung.
  // prettier-ignore
  phrases: [
    phrase('HO HO HO',                  'x... x... x... ....'),
    phrase('HY-VÄÄ JOU-LUA',            'x... x... x... x...'),
    phrase('TÄH-TI LOIS-TAA',           'x... x... x... x...'),
    phrase('JOU-LU KUU-SI',             'x... x... x.x. ....'),
    phrase('KEL-LOT SOI-VAT',           'x... x.x. x... ....'),
    phrase('GLÖ-GI GLÖ-GI KUU-MAA',     'x.x. x.x. x... x...'),
    phrase('PI-PA-RI TUOK-SUU',         'x... x.x. x... x...'),
    phrase('HO HO HO HO HO HO',         'x.x. x... x.x. x...'),
    phrase('TONT-TU TANS-SII TAAS',     'x.x. x... x... x...'),
    phrase('LU-MI SA-TAA',              'x... x.x. ..x. ....'),
    phrase('RII-SI PUU-ROA',            'x... x.x. ..x. ....'),
    phrase('PA-KET-TI PA-KET-TI',       'x.x. x... x.x. x...'),
    phrase('PET-TE-RI PU-NA-KUO-NO',    'x.x. x... x.x. x.x.'),
    phrase('TUI-KI TUI-KI TÄH-TI',      'x.x. x.x. x... x...'),
    phrase('HO HO HO HO HO',            'x... x.x. ..x. x...'),
    phrase('HY-VÄÄ JOU-LUA KAI-KIL-LE', 'x.x. x.x. x.x. x...'),
  ],
});
