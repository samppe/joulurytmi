/** Joulupuu on rakennettu, a Finnish folk tune published in 1819 (public domain), new lyrics. */
import { defineSong, phrase } from '../song/Song.ts';

export const joulupuu = defineSong({
  title: 'Joulupuu on rakennettu',
  tempo: 96,
  singsMelody: true,
  // One bar per phrase. The tune has eight bars and is sung twice.
  chords: 'Dm F Bb-Gm C-F  Gm Dm-Gm Dm-A Dm',
  melody: [
    'F5 .  .  .   F5 .  .  .   E5 .  .  .   D5 .  .  .',
    'A5 .  .  .   A5 .  .  .   G5 .  .  .   F5 .  .  .',
    'D6 .  .  .   D6 .  .  .   C6 .  .  .   Bb5 . A5 .',
    'G5 .  .  .   G5 .  .  .   A5 .  .  .   .  .  .  .',
    'D6 .  .  .   D6 .  .  .   C6 .  .  .   Bb5 . .  .',
    'A5 .  .  .   A5 .  .  .   Bb5 . .  .   G5 .  .  .',
    'F5 .  .  .   F5 .  .  .   E5 .  .  .   E5 .  .  .',
    'D5 .  .  .   D5 .  .  .   D5 .  .  .   .  .  .  .',
  ],
  // prettier-ignore
  phrases: [
    // The rhythm of the original song.
    phrase('JOU-LU-KUU-SI',             'x... x... x... x...'),
    phrase('KO-RIS-TEL-LAAN',           'x... x... x... x...'),
    phrase('TÄH-TI LOIS-TAA',           'x... x... x... x...'),
    phrase('LAT-VAS-SA',                'x... x... x... ....'),
    phrase('PAL-LOT KEI-NUU',           'x... x... x... x...'),
    phrase('OK-SAT NOT-KUU',            'x... x... x... x...'),
    phrase('TONT-TU TANS-SII',          'x... x... x... x...'),
    phrase('TAH-DIS-SA',                'x... x... x... ....'),
    // The same tune with more syllables.
    phrase('PUK-KI KO-PUT-TAA',         'x... x... x.x. x...'),
    phrase('KOP KOP KO-PU-TI KOP',      'x... x... x.x. x.x.'),
    phrase('SÄK-KI PAI-NAA PAL-JON',    'x.x. x... x... x.x.'),
    phrase('HUH HUH HEI',               'x... x... x... ....'),
    phrase('KUU-SEN AL-LE LAH-JAT',     'x.x. x.x. x... x...'),
    phrase('SÄK-KI TYH-JÄ',             'x... x... x... x...'),
    phrase('LAU-LE-TAAN YH-DES-SÄ',     'x.x. x... x.x. x...'),
    phrase('HY-VÄÄ JOU-LUA',            'x.x. x... x... ....'),
  ],
});
