/** Deck the Halls, a Welsh tune printed in 1794 (public domain), new lyrics about a sauna. */
import { defineSong, phrase } from '../song/Song.ts';

export const joulusauna = defineSong({
  title: 'Joulusauna',
  tempo: 100,
  singsMelody: true,
  // One bar per phrase, as in a score from 1877.
  chords: `
    F-F-F-C  Dm-C-F-F  C  F-C-F-F
    F-F-F-C  Dm-C-F-F  C  F-C-F-F
    C  F
    F-F-F-C  Dm-C-F-F  Bb-F  F-C-F-F`,
  melody: [
    'C6 .  .  .   .  .  Bb5 .  A5 .  .  .   G5 .  .  .',
    'F5 .  .  .   G5 .  .  .   A5 .  .  .   F5 .  .  .',
    'G5 .  A5 .   Bb5 . G5 .   A5 .  .  .   .  .  G5 .',
    'F5 .  .  .   E5 .  .  .   F5 .  .  .   .  .  .  .',
    'C6 .  .  .   .  .  Bb5 .  A5 .  .  .   G5 .  .  .',
    'F5 .  .  .   G5 .  .  .   A5 .  A5 .   F5 .  .  .',
    'G5 .  A5 .   Bb5 . G5 .   A5 .  .  .   .  .  G5 .',
    'F5 .  .  .   E5 .  .  .   F5 .  .  .   .  .  .  .',
    'G5 .  .  .   .  .  A5 .   Bb5 . .  .   G5 .  .  .',
    'A5 .  .  .   .  .  Bb5 .  C6 .  .  .   A5 .  .  .',
    'C6 .  .  .   .  .  Bb5 .  A5 .  .  .   G5 .  .  .',
    'F5 .  .  .   G5 .  .  .   A5 .  .  .   F5 .  .  .',
    'D6 .  D6 .   D6 .  D6 .   C6 .  .  .   .  .  Bb5 .',
    'A5 .  .  .   G5 .  .  .   F5 .  .  .   .  .  .  .',
  ],
  // prettier-ignore
  phrases: [
    phrase('JOU-LU-SAU-NA',             'x... ..x. x... x...'),
    phrase('LÄM-PI-ÄÄ JO',              'x... x... x... x...'),
    phrase('LA LA LA LA LAA LA',        'x.x. x.x. x... ..x.'),
    phrase('LA LA LAA',                 'x... x... x... ....'),
    phrase('TONT-TU HEIT-TÄÄ',          'x... ..x. x... x...'),
    phrase('LI-SÄÄ LÖY-LY-Ä',           'x... x... x.x. x...'),
    phrase('LA LA LA LA LAA LA',        'x.x. x.x. x... ..x.'),
    phrase('LA LA LAA',                 'x... x... x... ....'),
    phrase('PUK-KI JUOK-SEE',           'x... ..x. x... x...'),
    phrase('LU-MI-HAN-KEEN',            'x... ..x. x... x...'),
    phrase('TA-KAI-SIN JO',             'x... ..x. x... x...'),
    phrase('SAU-NAAN RYN-TÄÄ',          'x... x... x... x...'),
    phrase('LA LA LA LA LAA LA',        'x.x. x.x. x... ..x.'),
    phrase('HY-VÄÄ JOU-LUA',            'x... x... x.x. ....'),
  ],
});
