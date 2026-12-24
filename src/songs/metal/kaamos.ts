/** An original song for this game. Kaamos is the polar night, when the sun does not rise. */
import { defineMetalSong } from '../../song/MetalSong.ts';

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
    },
    {
      bars: 8,
      tempo: 184,
      drums: 'blast',
      ...darkness,
      buttons: 'L...R...L.R.L... R...L...R.L.R...',
    },
    { bars: 4, tempo: 176, drums: 'gallop', riff: march, buttons: 'L...R...L...R.R.' },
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
    },
    { bars: 8, tempo: 104, drums: 'half', riff: ice, buttons: 'B...LR..R...L.R. B...LR..L...R...' },
    {
      bars: 8,
      tempo: 184,
      drums: 'doubleKick',
      ...sunrise,
      buttons: 'R.....L.R...L... L.R.L.R.L.......',
    },
    {
      bars: 8,
      tempo: 192,
      drums: 'blast',
      ...sunrise,
      buttons: 'L.R.L.R.L.R.L... R.L.R.L.R.L.R...',
    },
    {
      bars: 2,
      tempo: 184,
      drums: 'hits',
      riff: 'E2:4 -:4 E2:4 -:4 | E2:16',
      buttons: 'B.......B....... B...............',
    },
  ],
});
