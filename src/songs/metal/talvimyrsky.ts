/**
 * Based on the first movement of "Winter" by Antonio Vivaldi (1678–1741), in the public domain.
 * The main section follows the famous "stamping one's feet" passage, the rest is arranged freely.
 */
import { defineMetalSong } from '../../song/MetalSong.ts';
import { both, elf, santa } from '../../song/vocals.ts';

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

/** Seven syllables, one on each beat of two bars. */
const beats = 'x...x...x...x... x...x...x.......';
/** Four beats and one long note. */
const longEnding = 'x...x...x...x... x...............';
const warriorOfSnow = [
  santa('KO-LA ON MUN MIEK-KA-NI', beats),
  santa('LU-MI-TÖI-DEN SO-TU-RI', beats),
];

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
      vocals: warriorOfSnow,
    },
    {
      bars: 8,
      tempo: 150,
      drums: 'doubleKick',
      ...storm,
      buttons: stormButtons,
      vocals: [
        santa('AU-RA-AU-TO TU-LEE TAAS', beats),
        santa('TYÖN-TÄÄ VAL-LIN PI-HAL-LE', beats),
        santa('SEL-KÄ ON JO VÄÄ-RÄ-NÄ', beats),
        santa('SIL-TI KO-LA LAU-LAA VAAN', beats),
      ],
    },
    {
      bars: 4,
      tempo: 150,
      drums: 'half',
      riff: frost,
      buttons: frostButtons,
      vocals: [
        santa('PA-LE-LEE! VAR-PAAT JÄÄ-TYY', 'x.....x.x....... x.....x.x...x...'),
        santa('PA-LE-LEE! SOR-MET JÄÄ-TYY', 'x.....x.x....... x.....x.x...x...'),
      ],
    },
    {
      bars: 4,
      tempo: 150,
      drums: 'half',
      riff: frost,
      lead: 'C5:12 C#5:4 | C5:8 G#4:8 | F4:12 G4:4 | G#4:8 G4:8',
      buttons: frostButtons,
      vocals: [elf('MIS-SÄ ON MUN LA-PA-SET?', beats), elf('KA-DON-NUT ON TOI-NEN-KIN', beats)],
    },
    {
      bars: 2,
      tempo: [150, 160],
      drums: 'build',
      riff: 'c3:2',
      lead: 'E4:4 G4:4 A#4:4 C#5:4 | E5:16',
      tremolo: true,
      buttons: 'L...R...L...R... L.R.L.R.L.R.L.R.',
      vocals: [elf('LU-MI TU-LEE TAAS!', longEnding)],
    },
    {
      bars: 8,
      tempo: 160,
      drums: 'blast',
      ...storm,
      buttons: stormButtons,
      vocals: [
        santa('MYRS-KY PEIT-TÄÄ PI-HA-TIEN', beats),
        santa('KA-DOK-SIS-SA NAA-PU-RI', beats),
        santa('MIS-SÄ AU-TO, MIS-SÄ TIE?', beats),
        santa('LU-MI VOIT-TI E-RÄN TÄÄN', beats),
      ],
    },
    {
      bars: 8,
      tempo: [160, 168],
      drums: 'doubleKick',
      ...storm,
      buttons: wildStormButtons,
      vocals: [
        ...warriorOfSnow,
        elf('HUO-MEN-NA SE SA-TAA TAAS', beats),
        elf('LU-MI TU-LEE TAAS!', longEnding),
      ],
    },
    {
      bars: 2,
      tempo: 160,
      drums: 'hits',
      riff: 'F2:4 -:4 C3:4 -:4 | F2:16',
      buttons: 'B.......B....... B...............',
      vocals: [both('KO-LAA-MAAN!', 'x.......x....... x...............')],
    },
  ],
});
