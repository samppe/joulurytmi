/** An original song for this game, in the spirit of the fast metal in 1990s shooter games. */
import { defineMetalSong } from '../../song/MetalSong.ts';

const freeze = `
  e2:2 e2:1 e2:1 e2:2 F2:2 e2:2 e2:1 e2:1 A#2:2 A2:2 |
  e2:2 e2:1 e2:1 e2:2 G2:2 F#2:3 F2:3 e2:2`;
const freezeButtons = 'L...L.R.L...R.R. L...L.R.R..R..L.';
const fastFreezeButtons = 'L.L.L.R.L.L.R.R. L.L.L.R.R..R..L.';

const chase = `
  e2:1 e2:1 e2:1 e2:1 e2:1 e2:1 G2:2 e2:1 e2:1 e2:1 e2:1 A#2:4 |
  e2:1 e2:1 e2:1 e2:1 e2:1 e2:1 C3:2 B2:4 A#2:4`;
const chaseButtons = 'L.R.L.R.L.R.B... L.R.L.R.L...R...';

const gate = {
  riff: 'E2:6 G2:2 A#2:6 A2:2 | C3:6 B2:2 F2:4 F#2:4',
  lead: 'E5:6 D5:2 C#5:6 E5:2 | G5:6 F#5:2 F5:4 D#5:4',
  tremolo: true,
};
const gateButtons = 'L.L...R.L.L...R. R.R...L.R...L...';

const solo = `
  E5:2 G5:2 A#5:2 A5:2 G5:2 E5:2 D5:2 E5:2 | G5:1 E5:1 G5:1 E5:1 A5:1 E5:1 A5:1 E5:1 A#5:4 A5:4 |
  B5:2 A#5:2 A5:2 G5:2 E5:2 G5:2 A5:2 E5:2 | D5:1 E5:1 D5:1 E5:1 F5:1 E5:1 F5:1 E5:1 D#5:4 E5:4`;
const soloButtons = `
  L.R.L.R.L.R.L.R. RLRLRLR.L...R...
  R.L.R.L.R.L.R.L. LRLRLRL.R...L...`;

export const helvetinPakkanen = defineMetalSong({
  title: 'HELVETIN PAKKANEN',
  composer: 'JOULURYTMI',
  sections: [
    { bars: 4, tempo: 166, drums: 'march', riff: freeze, buttons: freezeButtons },
    { bars: 4, tempo: 170, drums: 'thrash', riff: freeze, buttons: fastFreezeButtons },
    { bars: 8, tempo: 170, drums: 'gallop', ...gate, buttons: gateButtons },
    { bars: 4, tempo: 172, drums: 'thrash', riff: chase, buttons: chaseButtons },
    { bars: 4, tempo: 172, drums: 'doubleKick', riff: chase, lead: solo, buttons: soloButtons },
    {
      bars: 6,
      tempo: 88,
      drums: 'half',
      riff: 'E2:6 e2:1 e2:1 F2:8 | E2:4 A#2:4 A2:4 D#2:4',
      buttons: 'B.....LRB....... L...R...L...B...',
    },
    { bars: 2, tempo: [150, 176], drums: 'build', riff: 'e2:2', buttons: 'L...R...L.R.L.R.' },
    {
      bars: 8,
      tempo: 176,
      drums: 'doubleKick',
      ...gate,
      buttons: 'L.L.R.R.L.L.R.R. R.L.R.L.R...L...',
    },
    { bars: 6, tempo: 180, drums: 'blast', riff: freeze, buttons: fastFreezeButtons },
    {
      bars: 2,
      tempo: 176,
      drums: 'hits',
      riff: 'E2:4 -:4 A#2:4 A2:4 | E2:16',
      buttons: 'B.......B...B... B...............',
    },
  ],
});
