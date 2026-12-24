/**
 * "Säkkijärven polkka", a Finnish folk tune. Only the melody is used. The well-known lyrics are
 * from 1953 and protected by copyright, so these are completely different.
 */
import { defineMetalSong } from '../../song/MetalSong.ts';
import { both, elf, santa } from '../../song/vocals.ts';

/** Three quick notes in the time of two steps. */
const triplet = (notes: string) =>
  notes
    .split(' ')
    .map((note) => `${note}:2/3`)
    .join(' ');

/** Half a bar: the bass on the beat and a chord between the beats. */
const oompah = (root: string) => `${root.toLowerCase()}:2 ${root}:2 `.repeat(2);
const accompaniment = (roots: string) => roots.split(' ').map(oompah).join('');

/**
 * Every line is two bars. The last notes of a part lead to the next one. Triplets are used only where
 * the drums leave room for them.
 */
const partA = `
  E5:2 ${triplet('B4 C5 B4')} A4:2 G4:2 ${triplet('G4 A4 G4')} F#4:2 F#4:2 ${triplet('F#4 G4 A4')}
  B4:2 ${triplet('A4 B4 A4')} G4:2 F#4:2 ${triplet('F#4 G4 F#4')} E4:2 E4:2 ${triplet('E4 G4 B4')}
  E5:2 ${triplet('B4 C5 B4')} A4:2 G4:2 ${triplet('G4 A4 G4')} F#4:2 F#4:2 ${triplet('F#4 G4 A4')}
  B4:2 ${triplet('B4 A#4 B4')} C#5:2 D#5:2 E5:2 -:2 E5:2 ${triplet('E4 G4 B4')}`;
const partB = `
  B4:2 E5:2 E5:1 D#5:1 E5:1 F#5:1 ${triplet('E5 F#5 E5')} D#5:2 D#5:3 B4:1
  B4:2 F#5:2 F#5:1 E5:1 F#5:1 G5:1 ${triplet('F#5 G5 F#5')} E5:2 E5:3 B4:1
  B4:2 E5:2 E5:1 D#5:1 E5:1 F#5:1 ${triplet('E5 F#5 E5')} D#5:2 D#5:2 ${triplet('D#5 F#5 A5')}
  B5:2 ${triplet('A5 B5 A5')} G5:2 F#5:2 E5:2 -:2 E5:2 -:1 B4:1`;
const partC = `
  B4:2 B4:1 G4:1 E4:2 E4:1 G4:1 B4:2 B4:1 G4:1 E4:2 E4:1 G4:1
  B4:2 B4:2 C5:3 B4:1 A4:1 B4:1 A4:1 G4:1 F#4:2 F#4:1 G4:1
  A4:2 A4:1 G4:1 F#4:2 F#4:1 G4:1 A4:2 A4:1 G4:1 F#4:2 F#4:1 G4:1
  A4:2 A4:2 B4:3 A4:1 G4:1 A4:1 G4:1 F#4:1 E4:2 E4:1 G4:1
  B4:2 B4:1 G4:1 E4:2 E4:1 G4:1 B4:2 B4:1 G4:1 E4:2 E4:1 G4:1
  B4:2 B4:2 E5:3 D5:1 C5:1 D5:1 C5:1 B4:1 A4:2 A4:1 B4:1
  C5:2 C5:1 B4:1 A4:1 C5:1 B4:1 A4:1 B4:2 B4:1 G4:1 E4:2 E4:1 G4:1
  B4:2 A#4:1 B4:1 C#5:2 D#5:2 E5:2 -:2 E5:2 B4:2`;
/** An octave higher than in the folk tune, as a guitar solo. */
const partD = `
  E5:1 D#5:1 E5:1 F#5:1 G5:1 F#5:1 G5:1 G#5:1 A5:1 G#5:1 A5:1 B5:1 C6:1 B5:1 A5:1 C6:1
  B5:1 B4:1 D#5:1 F#5:1 B5:1 A5:1 G5:1 F#5:1 E5:1 D#5:1 E5:1 F#5:1 G5:1 F#5:1 G5:1 G#5:1
  E5:1 D#5:1 E5:1 F#5:1 G5:1 F#5:1 G5:1 G#5:1 A5:1 G#5:1 A5:1 B5:1 C6:1 B5:1 A5:1 C6:1
  B5:1 B4:1 D#5:1 F#5:1 B5:1 A5:1 G5:1 F#5:1 E5:2 -:2 E5:2 G4:1 B4:1`;

const chordsA = 'E2 A2 B2 E2 E2 A2 B2 E2';
const chordsB = 'E2 B2 B2 E2 E2 B2 B2 E2';
const chordsC = 'E2 E2 E2 A2 B2 B2 B2 E2 E2 E2 E2 A2 A2 E2 B2 E2';

const buttonsA = `
  R.L.R.L.R.L.L... R.L.R.L.R.L.L...
  R.L.R.L.R.L.L... R.L.R.L.B...B...`;
const buttonsB = `
  L.R.R...L.R.L... L.R.R...R.L.L...
  L.R.R...L.R.L... R.L.R.L.B...B...`;
const buttonsC = `
  R.R.L.L.R.R.L.L. R.R.R...L.L.R...
  R.R.L.L.R.R.L.L. R.R.R...L.L.L...
  R.R.L.L.R.R.L.L. R.R.R...L.L.L...
  R.R.L.L.R.R.L.L. L.R.L.R.B...B...`;
const buttonsD = `
  L.R.L.R.L.R.LRLR L.R.L.R.R.L.R...
  L.R.L.R.L.R.LRLR L.R.L.R.B...B...`;

/** Seven syllables, one on each beat of two bars. */
const beats = 'x...x...x...x... x...x...x.......';

export const sakkijarvenPolkka = defineMetalSong({
  title: 'SÄKKIJÄRVEN POLKKA',
  composer: 'KANSANSÄVELMÄ',
  sections: [
    // It begins like a funeral march, until the band cannot hold back any more.
    {
      bars: 4,
      tempo: 92,
      drums: 'half',
      riff: 'E2:8 A2:8 | B2:8 E2:8 | E2:8 A2:8 | B2:8 E2:8',
      lead: partA,
      buttons: 'R...L...R.L.L... R...L...R.L.L... R...L...R.L.L... R.L.R.L.B.......',
      vocals: [elf('LAT-TI-A ON HIL-JAI-NEN', beats), elf('KU-KAAN TÄÄL-LÄ TANS-SI EI', beats)],
    },
    {
      bars: 8,
      tempo: 146,
      drums: 'polka',
      riff: accompaniment(chordsA),
      lead: partA,
      buttons: buttonsA,
      vocals: [
        santa('SAAP-PAAT AL-KAA KO-PIS-TA', beats),
        santa('PÖY-DÄT KAA-TUU TIEL-TÄ POIS', beats),
        santa('TONT-TU SOIT-TAA KI-TA-RAA', beats),
        santa('LAT-TI-A JO NOT-KAH-TAA', beats),
      ],
    },
    {
      bars: 8,
      tempo: 150,
      drums: 'polka',
      riff: accompaniment(chordsB),
      lead: partB,
      buttons: buttonsB,
      vocals: [
        elf('POLK-KA KÄS-KEE TANS-SI-MAAN', beats),
        elf('PAK-KA-NEN SAA PAU-KUT-TAA', beats),
        elf('NAA-PU-RIT-KIN HE-RÄ-SI', beats),
        elf('TU-LI-VAT JA TANS-SI-VAT', beats),
      ],
    },
    {
      bars: 8,
      tempo: 152,
      drums: 'gallop',
      riff: accompaniment(chordsC),
      lead: partC,
      buttons: buttonsC,
      vocals: [
        santa('YK-SI, KAK-SI, KOL-ME, HOP!', beats),
        both('JAL-KA Y-LÖS, TOI-NEN, HOP!', beats),
        santa('PAR-TA HEI-LUU, TUK-KA, HOP!', beats),
        both('YK-SI, KAK-SI, KOL-ME, HOP!', beats),
      ],
    },
    {
      bars: 8,
      tempo: 148,
      drums: 'doubleKick',
      riff: accompaniment(chordsA),
      lead: partD,
      buttons: buttonsD,
    },
    {
      bars: 8,
      tempo: [156, 176],
      // Even hits only, because the triplets of the melody clash with a steady double kick.
      drums: 'fastPolka',
      riff: accompaniment(chordsA),
      lead: partA,
      buttons: buttonsA,
      vocals: [
        both('POLK-KA KÄS-KEE TANS-SI-MAAN', beats),
        both('AA-MUUN AS-TI JAK-SE-TAAN', beats),
        both('SAAP-PAAT SU-LAA LAT-TI-AAN', beats),
        both('VIE-LÄ KER-RAN UU-DES-TAAN!', beats),
      ],
    },
    {
      bars: 2,
      tempo: 160,
      drums: 'hits',
      riff: 'E2:4 -:4 B2:4 -:4 | E2:16',
      buttons: 'B.......B....... B...............',
      vocals: [both('POLK-KA! HEI!', 'x.......x....... x...............')],
    },
  ],
});
