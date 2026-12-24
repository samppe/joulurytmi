/**
 * "In the Hall of the Mountain King" by Edvard Grieg (1843–1907), in the public domain.
 * It gets faster and faster until the end, like the original.
 */
import { defineMetalSong } from '../../song/MetalSong.ts';
import { both, elf, santa } from '../../song/vocals.ts';

const theme = `
  B2:2 C#3:2 D3:2 E3:2 F#3:2 D3:2 F#3:4 | F3:2 C#3:2 F3:4 E3:2 C3:2 E3:4 |
  B2:2 C#3:2 D3:2 E3:2 F#3:2 D3:2 F#3:2 B3:2 | A3:2 F#3:2 D3:2 F#3:2 A3:8`;
const answer = `
  F#2:2 G#2:2 A#2:2 B2:2 C#3:2 A#2:2 C#3:4 | D3:2 A#2:2 D3:4 C#3:2 A#2:2 C#3:4 |
  F#2:2 G#2:2 A#2:2 B2:2 C#3:2 A#2:2 C#3:4 | D3:2 A#2:2 D3:4 C#3:8`;
const sneaking = (line: string) => line.toLowerCase();

/** The same melodies two octaves higher. */
const highTheme = `
  B4:2 C#5:2 D5:2 E5:2 F#5:2 D5:2 F#5:4 | F5:2 C#5:2 F5:4 E5:2 C5:2 E5:4 |
  B4:2 C#5:2 D5:2 E5:2 F#5:2 D5:2 F#5:2 B5:2 | A5:2 F#5:2 D5:2 F#5:2 A5:8`;
const highAnswer = `
  F#4:2 G#4:2 A#4:2 B4:2 C#5:2 A#4:2 C#5:4 | D5:2 A#4:2 D5:4 C#5:2 A#4:2 C#5:4 |
  F#4:2 G#4:2 A#4:2 B4:2 C#5:2 A#4:2 C#5:4 | D5:2 A#4:2 D5:4 C#5:8`;

const themeChords = 'B2:16 | B2:16 | B2:16 | D3:16';
const answerChords = 'F#2:16 | F#2:16 | F#2:16 | F#2:16';

const easyButtons = `
  L...R...L...R... L...R...L...R...
  L...R...L...R... L.R.L.R.B.......`;
const themeButtons = `
  L.R.L.R.L.R.L... R.L.R...R.L.R...
  L.R.L.R.L.R.L.R. L.R.L.R.B.......`;
const answerButtons = `
  L.R.L.R.L.R.L... R.L.R...R.L.R...
  L.R.L.R.L.R.L... R.L.R...B.......`;

/** Seven syllables, one on each beat of two bars. */
const beats = 'x...x...x...x... x...x...x.......';

export const vuorenpeikko = defineMetalSong({
  title: 'VUORENPEIKKO',
  composer: 'EDVARD GRIEG',
  sections: [
    { bars: 4, tempo: [112, 120], drums: 'march', riff: sneaking(theme), buttons: easyButtons },
    {
      bars: 4,
      tempo: [120, 130],
      drums: 'march',
      riff: sneaking(answer),
      buttons: easyButtons,
      vocals: [
        santa('PEIK-KO KUOR-SAA VUO-RES-SAAN', 'x.x.x.x.x.x.x...'),
        santa('HIL-JAA NYT, HIL-JAA NYT', 'x.x.x...x.x.x...'),
        santa('TONT-TU HII-PII VAR-PAIL-LAAN', 'x.x.x.x.x.x.x...'),
        santa('HIL-JAA NYT, HYS!', 'x.x.x...x.......'),
      ],
    },
    {
      bars: 4,
      tempo: [130, 140],
      drums: 'rock',
      riff: theme,
      buttons: themeButtons,
      vocals: [
        santa('SIL-LOIN PEIK-KO HE-RÄ-SI', 'x.x.x.x.x.x.x...'),
        santa('KU-KA TUU? KU-KA TUU?', 'x.x.x...x.x.x...'),
        santa('KU-KA MI-NUN KUL-TA-NI VEI?', 'x.x.x.x.x.x.x.x.'),
        santa('JUOK-SE, TONT-TU, NYT!', 'x.x.x.x.x.......'),
      ],
    },
    {
      bars: 4,
      tempo: [140, 150],
      drums: 'gallop',
      riff: answer,
      lead: highAnswer,
      buttons: answerButtons,
      vocals: [
        elf('JUOK-SEN MIN-KÄ KIN-TUIS-TA', 'x.x.x.x.x.x.x...'),
        elf('LÄH-TEE VAAN, LÄH-TEE VAAN', 'x.x.x...x.x.x...'),
        elf('PEIK-KO PUH-KUU NIS-KAAN JO', 'x.x.x.x.x.x.x...'),
        elf('AUT-TA-KAA NYT!', 'x.x.x...x.......'),
      ],
    },
    {
      bars: 4,
      tempo: [150, 162],
      drums: 'gallop',
      riff: theme,
      lead: highTheme,
      buttons: themeButtons,
      vocals: [
        santa('VUO-REN PEIK-KO SUUT-TUU NYT', beats),
        santa('MAA JA MET-SÄ TÄ-RI-SEE', beats),
      ],
    },
    {
      bars: 4,
      tempo: [162, 174],
      drums: 'doubleKick',
      riff: answerChords,
      lead: highAnswer,
      buttons: answerButtons,
      vocals: [
        elf('PUL-KAN SEL-KÄÄN HYP-PÄÄN NYT', beats),
        elf('MÄ-KI JYRK-KÄ, LIU-KAS ON', beats),
      ],
    },
    {
      bars: 8,
      tempo: [174, 200],
      drums: 'blast',
      riff: themeChords,
      lead: highTheme,
      buttons: themeButtons,
      vocals: [
        santa('TU-LE TÄN-NE, TONT-TU-NEN!', beats),
        elf('ET SAA KIIN-NI, LAIS-KU-RI!', beats),
        santa('KUL-TA MUL-LE TA-KAI-SIN!', beats),
        elf('PULK-KA LEN-TÄÄ, HUI-KE-AA!', beats),
      ],
    },
    {
      bars: 4,
      tempo: 200,
      drums: 'hits',
      riff: 'B2:4 -:4 B2:4 -:4 | B2:4 -:4 B2:4 -:4 | F#2:4 -:4 F#2:4 -:4 | B2:16',
      buttons: 'B.......B....... B.......B....... B.......B....... B...............',
      vocals: [
        both(
          'TONT-TU VOIT-TI KUL-LAN! HEI!',
          'x.......x....... x.......x....... x.......x....... x...............',
        ),
      ],
    },
  ],
});
