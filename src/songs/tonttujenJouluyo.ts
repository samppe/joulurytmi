/** Tonttujen jouluyö (Tomtarnas julnatt) by Vilhelm Sefve, 1898 (public domain), new lyrics. */
import { defineSong, phrase } from '../song/Song.ts';

export const tonttujenJouluyo = defineSong({
  title: 'Tonttujen jouluyö',
  tempo: 88,
  singsMelody: true,
  // One bar per phrase. The tune has six bars and is sung twice.
  chords: 'F F-C Gm Gm-F F C-F',
  // The bells play the quick notes of the original. They are too quick to tap, so the
  // characters sing only every other one of them.
  melody: [
    'F5 .  C5 .   F5 .  C5 .   F5 E5 F5 G5  A5 .  F5 .',
    'C6 .  .  .   Bb5 . .  .   A5 .  .  .   G5 .  .  .',
    'G5 .  D5 .   G5 .  D5 .   G5 F#5 G5 A5 Bb5 . G5 .',
    'D6 .  .  .   C6 .  .  .   Bb5 . .  .   A5 .  .  .',
    'F5 .  C5 .   F5 .  C5 .   F5 E5 F5 G5  A5 .  F5 .',
    'C6 .  .  .   C6 .  .  .   F5 .  .  .   .  .  .  .',
  ],
  // prettier-ignore
  phrases: [
    phrase('YÖL-LÄ HIL-JAA TONT-TU HII-PII',      'x.x. x.x. x.x. x.x.'),
    phrase('TONT-TU HII-PII',                     'x... x... x... x...'),
    phrase('KEIT-TI-ÖÖN PÄIN VAR-PAIL-LAN-SA',    'x.x. x.x. x.x. x.x.'),
    phrase('VAR-PAIL-LAN-SA',                     'x... x... x... x...'),
    phrase('TIP TAP TIP TAP TIP-PE TIP TAP',      'x.x. x.x. x.x. x.x.'),
    phrase('TIP TIP TAP',                         'x... x... x... ....'),
    phrase('KAA-PIN TAK-KAA LÖY-TYY KINK-KU',     'x.x. x.x. x.x. x.x.'),
    phrase('LÖY-TYY KINK-KU',                     'x... x... x... x...'),
    phrase('PUK-KI KUOR-SAA EI SE HUO-MAA',       'x.x. x.x. x.x. x.x.'),
    phrase('EI SE HUO-MAA',                       'x... x... x... x...'),
    phrase('NAM NAM NAM NAM KAIK-KI SYÖ-TIIN',    'x.x. x.x. x.x. x.x.'),
    phrase('HY-VÄÄ YÖ-TÄ',                        'x... x... x.x. ....'),
  ],
});
