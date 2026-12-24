/**
 * How the mouth makes the sound of each letter. The numbers were measured from real Finnish speech
 * and then adjusted, because a sung consonant has to be heard over a band.
 */

/** How the mouth is held at one moment. */
export interface Mouth {
  /** The three lowest resonances (formants) in hertz. */
  readonly formants: readonly [number, number, number];
  /** How strongly each resonance is heard. */
  readonly levels: readonly [number, number, number];
}

export interface Noise {
  readonly type: BiquadFilterType;
  readonly frequency: number;
  /** This share of the vowel's second formant is added to the frequency. */
  readonly lean?: number;
  readonly q: number;
  readonly volume: number;
}

export interface Consonant {
  /** The levels are zero when the voice is silent. */
  readonly mouth: Mouth;
  /** This share of the vowel's second formant is added to the second formant. */
  readonly lean: number;
  /** Length in the beginning and at the end of a syllable, in seconds. */
  readonly opening: number;
  readonly closing: number;
  /** How long the mouth moves between the consonant and the vowel, in seconds. */
  readonly glide: number;
  /** The vowel grows out of the consonant slowly instead of breaking out of it. */
  readonly isSoft?: boolean;
  /** The tongue flutters against the roof of the mouth. */
  readonly isTrill?: boolean;
  /** Air rushing through a narrow gap for as long as the consonant lasts. */
  readonly hisses?: readonly Noise[];
  /** Air bursting out when the closed mouth opens. */
  readonly pop?: Noise;
}

const VOWELS: Record<string, Mouth> = {
  A: { formants: [690, 1090, 2600], levels: [1, 0.85, 0.2] },
  E: { formants: [460, 1980, 2700], levels: [1, 0.75, 0.65] },
  I: { formants: [290, 2250, 2900], levels: [1, 0.5, 0.5] },
  O: { formants: [460, 840, 2400], levels: [1, 0.5, 0.07] },
  U: { formants: [300, 680, 2150], levels: [1, 0.35, 0.03] },
  Y: { formants: [300, 1750, 2150], levels: [1, 0.45, 0.4] },
  Ä: { formants: [710, 1550, 2580], levels: [1, 0.9, 0.45] },
  Ö: { formants: [460, 1550, 2230], levels: [1, 0.5, 0.45] },
  /** The same as O. */
  Å: { formants: [460, 840, 2400], levels: [1, 0.5, 0.07] },
};

const SILENT = [0, 0, 0] as const;

const T: Consonant = {
  mouth: { formants: [350, 540, 2650], levels: SILENT },
  lean: 0.7,
  opening: 0.012,
  closing: 0.09,
  glide: 0.045,
  pop: { type: 'bandpass', frequency: 4200, q: 1, volume: 1 },
};

const K: Consonant = {
  mouth: { formants: [400, 250, 2200], levels: SILENT },
  lean: 1,
  opening: 0.018,
  closing: 0.09,
  glide: 0.045,
  pop: { type: 'bandpass', frequency: 800, lean: 1, q: 3, volume: 1.6 },
};

const P: Consonant = {
  mouth: { formants: [400, 150, 2200], levels: SILENT },
  lean: 0.75,
  opening: 0.01,
  closing: 0.09,
  glide: 0.025,
  pop: { type: 'lowpass', frequency: 700, q: 1, volume: 1.9 },
};

/** The voice hums behind the closed mouth just before B, D and G. */
const HUM: Consonant = {
  mouth: { formants: [220, 1200, 2500], levels: [0.25, 0, 0] },
  lean: 0.2,
  opening: 0.03,
  closing: 0.05,
  glide: 0.03,
};

const L: Consonant = {
  mouth: { formants: [400, 570, 2520], levels: [0.75, 0.25, 0.16] },
  lean: 0.4,
  opening: 0.055,
  closing: 0.08,
  glide: 0.03,
};

const M: Consonant = {
  mouth: { formants: [230, 720, 2300], levels: [0.65, 0.04, 0.012] },
  lean: 0.12,
  opening: 0.06,
  closing: 0.085,
  glide: 0.028,
};

const N: Consonant = {
  mouth: { formants: [230, 1180, 2650], levels: [0.65, 0.025, 0.02] },
  lean: 0.3,
  opening: 0.055,
  closing: 0.085,
  glide: 0.05,
};

const V: Consonant = {
  mouth: { formants: [290, 520, 2250], levels: [0.13, 0.05, 0.02] },
  lean: 0.45,
  opening: 0.05,
  closing: 0.07,
  glide: 0.045,
  isSoft: true,
};

const J: Consonant = {
  mouth: { formants: [250, 1935, 2850], levels: [0.4, 0.3, 0.2] },
  lean: 0.1,
  opening: 0.04,
  closing: 0.07,
  glide: 0.09,
  isSoft: true,
};

const R: Consonant = {
  mouth: { formants: [450, 880, 2000], levels: [0.42, 0.28, 0.22] },
  lean: 0.3,
  opening: 0.075,
  closing: 0.09,
  glide: 0.03,
  isTrill: true,
};

const S: Consonant = {
  mouth: { formants: [350, 1000, 2650], levels: SILENT },
  lean: 0.45,
  opening: 0.085,
  closing: 0.09,
  glide: 0.045,
  hisses: [{ type: 'bandpass', frequency: 4900, q: 1.4, volume: 1.1 }],
};

const F: Consonant = {
  mouth: { formants: [350, 520, 2250], levels: SILENT },
  lean: 0.45,
  opening: 0.085,
  closing: 0.09,
  glide: 0.045,
  hisses: [{ type: 'highpass', frequency: 1200, q: 0.7, volume: 0.2 }],
};

/** The breath takes the color of the vowel. */
const H: Consonant = {
  mouth: { formants: [500, 0, 2600], levels: SILENT },
  lean: 1,
  opening: 0.055,
  closing: 0.08,
  glide: 0.02,
  hisses: [
    { type: 'bandpass', frequency: 0, lean: 1, q: 2, volume: 0.9 },
    { type: 'bandpass', frequency: 2700, q: 2, volume: 0.32 },
  ],
};

/** Some letters are two sounds in a row, and some share the sound of another letter. */
const CONSONANTS: Record<string, readonly Consonant[]> = {
  B: [HUM, P],
  C: [K],
  D: [HUM, T],
  F: [F],
  G: [HUM, K],
  H: [H],
  J: [J],
  K: [K],
  L: [L],
  M: [M],
  N: [N],
  P: [P],
  Q: [K],
  R: [R],
  S: [S],
  T: [T],
  V: [V],
  W: [V],
  X: [K, S],
  Z: [T, S],
};

export interface Syllable {
  readonly opening: readonly Consonant[];
  readonly firstVowel: Mouth;
  readonly lastVowel: Mouth;
  readonly closing: readonly Consonant[];
}

/** Reads syllables such as JOU and KUOR. Other characters than letters are left out. */
export function readSyllable(letters: string): Syllable {
  const [, opening, vowels, closing] = /^([^AEIOUYÅÄÖ]*)([AEIOUYÅÄÖ]*)(.*)$/.exec(letters)!;
  const firstVowel = VOWELS[vowels[0] ?? 'O'];
  const lastVowel = VOWELS[vowels.at(-1) ?? 'O'];
  return {
    opening: consonantsBeside(firstVowel, opening),
    firstVowel,
    lastVowel,
    closing: consonantsBeside(lastVowel, closing),
  };
}

const consonantsBeside = (vowel: Mouth, letters: string): Consonant[] =>
  [...letters]
    .flatMap((letter) => CONSONANTS[letter] ?? [])
    .map((consonant) => leanTowards(vowel, consonant));

/** The mouth prepares for the vowel already during the consonant, which colors the consonant. */
function leanTowards(vowel: Mouth, consonant: Consonant): Consonant {
  const vowelSecond = vowel.formants[1];
  const [first, second, third] = consonant.mouth.formants;
  const leaning = second + consonant.lean * vowelSecond;
  const lean = (noise: Noise): Noise => ({
    ...noise,
    frequency: noise.frequency + (noise.lean ?? 0) * vowelSecond,
  });
  return {
    ...consonant,
    mouth: {
      formants: [first, leaning, Math.max(third, leaning + 400)],
      levels: consonant.mouth.levels,
    },
    hisses: consonant.hisses?.map(lean),
    pop: consonant.pop && lean(consonant.pop),
  };
}
