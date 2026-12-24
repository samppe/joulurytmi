/**
 * Based on the first movement of "Winter" by Antonio Vivaldi (1678–1741), in the public domain.
 * The main section follows the famous "stamping one's feet" passage, the rest is arranged freely.
 */
import { defineMetalSong } from '../../song/MetalSong.ts';

/** Four quick jumps between two notes. */
const shiver = (high: string, low: string) => `${high}:1 ${low}:1 `.repeat(4);

const storm = {
  riff: `
    F2:8 C3:8 | F2:8 A#2:8 | D#3:8 G#2:8 | C#3:8 A#2:8 |
    C3:8 F2:8 | A#2:8 C3:8 | C#3:8 C3:8 | F2:16`,
  lead: `
    F4:8 G4:8 | ${shiver('G#5', 'C5')} C#5:8 | ${shiver('G5', 'C#5')} C5:8 |
    ${shiver('F5', 'C5')} A#4:8 | ${shiver('E5', 'A#4')} G#4:8 | ${shiver('C#5', 'F4')} G4:8 |
    C#5:4 A#4:4 G4:4 E4:4 | F4:16`,
  tremolo: true,
};
const stormButtons = `
  L...L...R...R... R.L.R.L.R...L... R.L.R.L.R...L... R.L.R.L.R...L...
  R.L.R.L.R...L... R.L.R.L.R...L... R...L...R...L... B.......B.......`;
const wildStormButtons = `
  L.L.L.L.R.R.R.R. R.L.R.L.RLRLR... R.L.R.L.RLRLR... R.L.R.L.RLRLR...
  R.L.R.L.RLRLR... R.L.R.L.RLRLR... R.L.R.L.R.L.R.L. B.......B.......`;

const frost = 'F2:6 f2:2 F#2:8 | F2:6 f2:2 D#2:4 E2:4';
const frostButtons = 'B.....L.R....... B.....L.R...L...';

export const talvimyrsky = defineMetalSong({
  title: 'TALVIMYRSKY',
  composer: 'ANTONIO VIVALDI',
  sections: [
    {
      bars: 4,
      tempo: 150,
      drums: 'march',
      riff: 'f2:2',
      lead: 'C4:16 | C#4:16 | A#3:16 | E4:16',
      tremolo: true,
      buttons: 'L...L...R...R...',
    },
    {
      bars: 4,
      tempo: 150,
      drums: 'gallop',
      riff: 'f2:2 f2:1 f2:1',
      lead: 'C5:16 | C#5:16 | A#4:16 | E5:16',
      tremolo: true,
      buttons: 'L.L.R...L.L.R... R.R.L...R.R.L...',
    },
    { bars: 8, tempo: 150, drums: 'doubleKick', ...storm, buttons: stormButtons },
    { bars: 4, tempo: 150, drums: 'half', riff: frost, buttons: frostButtons },
    {
      bars: 4,
      tempo: 150,
      drums: 'half',
      riff: frost,
      lead: 'C5:12 C#5:4 | C5:8 G#4:8 | F4:12 G4:4 | G#4:8 G4:8',
      buttons: frostButtons,
    },
    {
      bars: 2,
      tempo: [150, 160],
      drums: 'build',
      riff: 'c3:2',
      lead: 'E4:4 G4:4 A#4:4 C#5:4 | E5:16',
      tremolo: true,
      buttons: 'L...R...L...R... L.R.L.R.L.R.L.R.',
    },
    { bars: 8, tempo: 160, drums: 'blast', ...storm, buttons: stormButtons },
    { bars: 8, tempo: [160, 168], drums: 'doubleKick', ...storm, buttons: wildStormButtons },
    {
      bars: 2,
      tempo: 160,
      drums: 'hits',
      riff: 'F2:4 -:4 C3:4 -:4 | F2:16',
      buttons: 'B.......B....... B...............',
    },
  ],
});
