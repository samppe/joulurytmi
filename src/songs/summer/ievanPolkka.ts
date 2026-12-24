/**
 * "Ievan polkka", also known as "Savitaipaleen polkka", a Finnish folk tune. Only the melody is
 * used, because the well-known lyrics are by Eino Kettunen (1894–1964) and protected by copyright.
 *
 * Every line is two bars of the game, which is four bars of the polka. The melody is an octave
 * higher than usually written, so that it is heard also on a phone.
 */
import { defineStrumSong } from '../../song/StrumSong.ts';

export const partA = `
  A4:2 D5:2 D5:2 E5:2 F5:2 D5:2 D5:2 F5:2 | E5:2 C5:2 C5:2 E5:2 F5:2 D5:2 D5:4 |
  A4:2 D5:2 D5:2 E5:2 F5:2 D5:2 D5:2 F5:2 | A5:2 G5:2 F5:2 E5:2 F5:2 D5:2 D5:4`;
const partB = `
  A5:2 A5:2 G5:2 F5:2 E5:2 C5:2 C5:2 E5:2 | G5:2 G5:2 F5:2 E5:2 F5:2 D5:2 D5:2 F5:2 |
  A5:2 A5:2 G5:2 F5:2 E5:2 C5:2 C5:2 E5:2 | G5:2 G5:2 F5:2 E5:2 F5:2 D5:2 D5:4`;
const partC = `
  D5:3 D5:1 D5:2 E5:2 F5:2 D5:2 D5:2 F5:2 | E5:2 C5:2 C5:2 E5:2 F5:1 E5:1 D5:1 C5:1 D5:2 A4:2 |
  D5:3 D5:1 D5:2 E5:2 F5:2 D5:2 D5:4 | G5:2 A5:1 G5:1 F5:2 E5:2 F5:2 D5:2 D5:4`;
export const partD = `
  A5:3 F5:1 F5:2 A5:2 G5:2 E5:2 E5:2 F5:2 | G5:2 A5:1 G5:1 F5:2 E5:2 D5:2 E5:2 F5:2 G5:2 |
  A5:3 F5:1 F5:2 A5:2 G5:2 E5:2 E5:2 F5:2 | G5:2 A5:1 G5:1 F5:2 E5:2 F5:2 D5:2 D5:4`;

export const harmonyA = 'Dm Dm C Dm Dm Dm A Dm';
const harmonyB = 'Dm C C Dm Dm C C Dm';
const harmonyC = 'Dm Dm C Dm Dm Dm A Dm';
export const harmonyD = 'F C A Dm F C A Dm';

/** The left button is the home chord and the right one all the others. */
const chordsA = '1111 2211 1111 2211';
const chordsB = '1122 2211 1122 2211';
const chordsD = '1122 2211 1122 2211';

export const ievanPolkka = defineStrumSong({
  title: 'IEVAN POLKKA',
  composer: 'KANSANSÄVELMÄ',
  sections: [
    // One new thing at a time: first only down, then both directions, and finally the chords.
    {
      bars: 4,
      tempo: 104,
      drums: 'march',
      harmony: harmonyA,
      lead: partA,
      strums: 'D.......D.......',
    },
    {
      bars: 4,
      tempo: 112,
      drums: 'polka',
      harmony: harmonyA,
      lead: partA,
      strums: 'D...D...D...D...',
    },
    {
      bars: 8,
      tempo: 114,
      drums: 'polka',
      harmony: harmonyB,
      lead: partB,
      strums: 'D...D.U.D...D... D...D.U.D.U.D...',
    },
    {
      bars: 4,
      tempo: 112,
      drums: 'polka',
      harmony: harmonyC,
      lead: partC,
      strums: 'D.......D.......',
      chords: chordsA,
    },
    {
      bars: 4,
      tempo: 114,
      drums: 'polka',
      harmony: harmonyC,
      lead: partC,
      strums: 'D...D...D...D...',
      chords: chordsA,
    },
    {
      bars: 8,
      tempo: 116,
      drums: 'polka',
      harmony: harmonyD,
      lead: partD,
      strums: 'D...D.U.D...D... D...D.U.D.U.D...',
      chords: chordsD,
    },
    {
      bars: 4,
      tempo: 120,
      drums: 'polka',
      harmony: harmonyA,
      lead: partA,
      strums: 'D.U.D...D.U.D...',
      chords: chordsA,
    },
    {
      bars: 4,
      tempo: [124, 144],
      drums: 'fastPolka',
      harmony: harmonyB,
      lead: partB,
      strums: 'D.U.D.U.D...D... D.U.D.U.D.U.D...',
      chords: chordsB,
    },
    {
      bars: 2,
      tempo: 132,
      drums: 'hits',
      harmony: 'Dm A Dm Dm',
      lead: 'D5:4 -:4 E5:4 -:4 | D5:16',
      strums: 'D.......D....... D...............',
      chords: '1122 1111',
    },
  ],
});
