/** An original song for this game. Kaamos is the polar night, when the sun does not rise. */
import { defineMetalSong } from '../../song/MetalSong.ts';
import { both, elf, rest, santa } from '../../song/vocals.ts';

const darkness = {
  riff: 'E2:16 | C3:16 | G2:16 | D3:8 B2:8',
  lead: 'B4:8 G4:8 | C5:8 G4:8 | B4:8 D5:8 | A4:8 F#4:8',
  tremolo: true,
};
const highDarkness = {
  ...darkness,
  lead: 'E5:8 B4:8 | G5:8 E5:8 | D5:8 B4:8 | A5:8 F#5:8',
};
const march = `
  E2:2 e2:1 e2:1 G2:2 e2:1 e2:1 A2:2 e2:1 e2:1 G2:2 F#2:2 |
  E2:2 e2:1 e2:1 G2:2 e2:1 e2:1 A#2:2 e2:1 e2:1 A2:2 F2:2`;
const ice = 'E2:4 e2:1 e2:1 -:2 F2:4 e2:2 E2:2 | E2:4 e2:1 e2:1 -:2 A#2:4 A2:4';
const sunrise = {
  riff: 'E2:16 | C3:16 | A2:16 | B2:16',
  lead: `
    E5:6 F#5:2 G5:4 F#5:4 | E5:6 D5:2 B4:8 | C5:6 D5:2 E5:4 C5:4 | B4:8 D#5:8 |
    E5:6 F#5:2 G5:4 A5:4 | B5:6 A5:2 G5:8 | A5:6 G5:2 F#5:4 E5:4 | D#5:8 F#5:8`,
};

/** Seven syllables, one on each beat of two bars. */
const beats = 'x...x...x...x... x...x...x.......';
const threeAndThree = 'x...x...x....... x...x...x.......';
/** The two halves of the lead guitar's line. */
const sunrises = 'x.....x.x...x... x.....x.x.......';
const sunStays = 'x.....x.x...x... x.......x.......';

export const kaamos = defineMetalSong({
  title: 'KAAMOS',
  composer: 'JOULURYTMI',
  sections: [
    {
      bars: 4,
      tempo: 100,
      drums: 'march',
      riff: 'E2:16 | C3:16 | G2:16 | B2:16',
      lead: 'E4:4 G4:4 B4:8 | C5:4 B4:4 G4:8 | D4:4 G4:4 B4:8 | A4:4 G4:4 F#4:8',
      buttons: 'L...R...L....... R...L...R.......',
      vocals: [
        elf('KEL-LO SOI: PI-ME-ÄÄ', threeAndThree),
        elf('PÄI-VÄ-KIN PI-ME-ÄÄ', threeAndThree),
      ],
    },
    {
      bars: 8,
      tempo: 184,
      drums: 'blast',
      ...darkness,
      buttons: 'L...R...L.R.L... R...L...R.L.R...',
      vocals: [
        santa('AU-RIN-KO EI NOU-SE-KAAN', beats),
        santa('VII-KON PÄÄS-TÄ EH-KÄ NÄÄN', beats),
        santa('TAS-KU-LAM-PUN VA-LOS-SA', beats),
        santa('ET-SIN JAL-KAAN SUK-KI-A', beats),
      ],
    },
    {
      bars: 4,
      tempo: 176,
      drums: 'gallop',
      riff: march,
      buttons: 'L...R...L...R.R.',
      vocals: [
        rest(1),
        both('KAH-VI-A!', 'x...x...x.......'),
        rest(1),
        both('MUS-TA-NA!', 'x...x...x.......'),
      ],
    },
    {
      bars: 4,
      tempo: 176,
      drums: 'gallop',
      riff: march,
      buttons: 'L.R.L...R.L.R.L. R.L.R...L.R.L.R.',
    },
    {
      bars: 8,
      tempo: 184,
      drums: 'doubleKick',
      ...highDarkness,
      buttons: 'L.R.L.R.L...R... R.L.R.L.R...L...',
      vocals: [
        elf('KUU ON TAAS MUN LAMP-PU-NI', beats),
        elf('LU-MI LOIS-TAA IK-KU-NAAN', beats),
        elf('YL-LÄ VIL-LA-PAI-TA-NI', beats),
        elf('O-DO-TAN MÄ KE-VÄT-TÄ', beats),
      ],
    },
    {
      bars: 8,
      tempo: 104,
      drums: 'half',
      riff: ice,
      buttons: 'B...LR..R...L.R. B...LR..L...R...',
      vocals: [
        santa('KAA-MOS SYÖ MUN KYNT-TI-LÄN', beats),
        santa('KAA-MOS JUO MUN KAH-VI-NI', beats),
        santa('KAA-MOS NUK-KUU SOH-VAL-LA', beats),
        santa('EI-KÄ LÄH-DE KO-TI-HIN', beats),
      ],
    },
    {
      bars: 8,
      tempo: 184,
      drums: 'doubleKick',
      ...sunrise,
      buttons: 'R.....L.R...L... L.R.L.R.L.......',
      vocals: [
        elf('VA-LO PA-LAA POH-JO-LAAN', sunrises),
        elf('LU-MI HOH-TAA KUL-TAA', sunStays),
        elf('HAN-GET SU-LAA PU-ROIK-SI', sunrises),
        elf('KE-VÄT TU-LEE VIH-DOIN', sunStays),
      ],
    },
    {
      bars: 8,
      tempo: 192,
      drums: 'blast',
      ...sunrise,
      buttons: 'L.R.L.R.L.R.L... R.L.R.L.R.L.R...',
      vocals: [
        both('VA-LO PA-LAA POH-JO-LAAN', sunrises),
        both('LU-MI HOH-TAA KUL-TAA', sunStays),
        both('AU-RIN-KO SE NOU-SI JO', sunrises),
        both('LAS-KI HE-TI TAAS POIS', sunStays),
      ],
    },
    {
      bars: 2,
      tempo: 184,
      drums: 'hits',
      riff: 'E2:4 -:4 E2:4 -:4 | E2:16',
      buttons: 'B.......B....... B...............',
      vocals: [both('KAH-VI-A!', 'x.......x....... x...............')],
    },
  ],
});
