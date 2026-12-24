/** An original song for this game, in the spirit of the fast metal in 1990s shooter games. */
import { defineMetalSong } from '../../song/MetalSong.ts';
import { both, elf, rest, santa } from '../../song/vocals.ts';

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

/** Seven syllables, one on each beat of two bars. */
const beats = 'x...x...x...x... x...x...x.......';
const threeAndThree = 'x...x...x....... x...x...x.......';
const fourAndTwo = 'x...x...x...x... x.......x.......';

export const helvetinPakkanen = defineMetalSong({
  title: 'HELVETIN PAKKANEN',
  composer: 'JOULURYTMI',
  sections: [
    {
      bars: 4,
      tempo: 166,
      drums: 'march',
      riff: freeze,
      buttons: freezeButtons,
      vocals: [rest(2), santa('HEL-VE-TIN PAK-KA-NEN', threeAndThree)],
    },
    {
      bars: 4,
      tempo: 170,
      drums: 'thrash',
      riff: freeze,
      buttons: fastFreezeButtons,
      vocals: [santa('MIT-TA-RI ON POH-JAS-SA', beats), santa('AU-TO EI TAAS KÄYN-NIS-TY', beats)],
    },
    {
      bars: 8,
      tempo: 170,
      drums: 'gallop',
      ...gate,
      buttons: gateButtons,
      vocals: [
        elf('HEL-VE-TIN PAK-KA-NEN', threeAndThree),
        elf('NE-NÄ JÄÄ-TYY KIIN-NI', fourAndTwo),
        elf('HEL-VE-TIN PAK-KA-NEN', threeAndThree),
        elf('KAL-SA-RIT ON KAH-DET', fourAndTwo),
      ],
    },
    {
      bars: 4,
      tempo: 172,
      drums: 'thrash',
      riff: chase,
      buttons: chaseButtons,
      vocals: [santa('VIL-LA-SU-KAT KOL-MET ON', beats), santa('SIL-TI VAR-PAAT KO-LI-SEE', beats)],
    },
    { bars: 4, tempo: 172, drums: 'doubleKick', riff: chase, lead: solo, buttons: soloButtons },
    {
      bars: 6,
      tempo: 88,
      drums: 'half',
      riff: 'E2:6 e2:1 e2:1 F2:8 | E2:4 A#2:4 A2:4 D#2:4',
      buttons: 'B.....LRB....... L...R...L...B...',
      vocals: [
        santa('MII-NUS NEL-JÄ-KYM-MEN-TÄ', 'x.......x....... x...x...x...x.x.'),
        santa('SAU-NAAN NYT JA HE-TI', 'x.......x....... x...x...x...x...'),
        santa('KIU-AS KUU-MAK-SI', 'x.......x....... x...x...x.......'),
      ],
    },
    {
      bars: 2,
      tempo: [150, 176],
      drums: 'build',
      riff: 'e2:2',
      buttons: 'L...R...L.R.L.R.',
      vocals: [both('LÖY-LY-Ä! LÖY-LY-Ä!', threeAndThree)],
    },
    {
      bars: 8,
      tempo: 176,
      drums: 'doubleKick',
      ...gate,
      buttons: 'L.L.R.R.L.L.R.R. R.L.R.L.R...L...',
      vocals: [
        both('HEL-VE-TIN PAK-KA-NEN', threeAndThree),
        elf('NE-NÄ JÄÄ-TYY KIIN-NI', fourAndTwo),
        both('HEL-VE-TIN PAK-KA-NEN', threeAndThree),
        elf('SIL-TI ON NIIN KAU-NIS', fourAndTwo),
      ],
    },
    {
      bars: 6,
      tempo: 180,
      drums: 'blast',
      riff: freeze,
      buttons: fastFreezeButtons,
      vocals: [
        santa('PAR-TA JÄÄS-SÄ, RAI-KAS SÄÄ', beats),
        santa('HU-PI LOP-PUU KE-SÄL-LÄ', beats),
        both('HEL-VE-TIN PAK-KA-NEN!', threeAndThree),
      ],
    },
    {
      bars: 2,
      tempo: 176,
      drums: 'hits',
      riff: 'E2:4 -:4 A#2:4 A2:4 | E2:16',
      buttons: 'B.......B...B... B...............',
      vocals: [both('VIL-LA-SUK-KA!', 'x.......x...x... x...............')],
    },
  ],
});
