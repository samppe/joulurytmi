/**
 * Sings any Finnish syllable, letter by letter. The mouth moves from the first consonants through
 * the vowels to the last consonants.
 *
 * This file decides when things happen. speechSounds.ts knows how the mouth is held in each sound,
 * and VocalTract.ts turns that into something to listen to.
 */
import { midiToFrequency, type AudioEngine } from './AudioEngine.ts';
import { readSyllable, type Consonant, type Mouth, type Syllable } from './speechSounds.ts';
import { QUICK, SOFT, VocalTract, type Voice } from './VocalTract.ts';

export const SANTA_VOICE: Voice = { volume: 0.95, formantScale: 1 };
export const ELF_VOICE: Voice = { volume: 0.75, formantScale: 1.25 };
/** The voices of the metal songs have to be heard over a loud band. */
export const SANTA_GROWL: Voice = {
  volume: 1,
  formantScale: 0.92,
  isGrowl: true,
  distortion: 1.5,
};
export const ELF_METAL_VOICE: Voice = { volume: 1.1, formantScale: 1.25, distortion: 1.5 };

/** The vowel starts this much after the beat, which leaves time for the volume to rise. */
const ATTACK_SECONDS = 0.008;
const SHORTEST_VOWEL_SECONDS = 0.1;
/** The last consonants never take more than this share of the syllable. */
const LONGEST_CLOSING = 0.5;
/** From one consonant to the next. */
const CONSONANT_GLIDE_SECONDS = 0.02;
/** A word's last K, P or T pops open more quietly than the first ones. */
const LAST_POP_VOLUME = 0.7;

export interface SungSyllable {
  /** When the beat is heard. */
  readonly time: number;
  /** In capitals, such as JOU. */
  readonly letters: string;
  readonly midi: number;
  readonly duration: number;
  /** A word's last K, P or T pops open. Inside a word the next syllable does that. */
  readonly endsWord: boolean;
}

export class Singer {
  private readonly engine: AudioEngine;

  constructor(engine: AudioEngine) {
    this.engine = engine;
  }

  /**
   * The vowel lands on the beat, so the first consonants are heard slightly before it. If it is
   * already too late for that, the syllable starts right away and the vowel comes after the beat.
   */
  sing({ time, letters, midi, duration, endsWord }: SungSyllable, voice: Voice) {
    const syllable = readSyllable(letters);
    const openingSeconds = sum(syllable.opening.map((consonant) => consonant.opening));
    const closingSeconds = sum(syllable.closing.map((consonant) => consonant.closing));

    const start = Math.max(this.engine.now, time + ATTACK_SECONDS - openingSeconds);
    const vowelStart = start + openingSeconds;
    const end = Math.max(time + duration, vowelStart + SHORTEST_VOWEL_SECONDS);
    const vowelEnd = end - Math.min(closingSeconds, (end - vowelStart) * LONGEST_CLOSING);

    const tract = new VocalTract(this.engine, voice, midiToFrequency(midi), start, end);
    singOpening(tract, syllable, start);
    singVowels(tract, syllable, vowelStart, vowelEnd);
    if (closingSeconds === 0) {
      tract.fadeOut(vowelStart + (end - vowelStart) * 0.6, end);
    } else {
      singClosing(tract, syllable, vowelEnd, (end - vowelEnd) / closingSeconds, endsWord);
      tract.fadeOut(end - 0.02, end + 0.01);
    }
  }
}

function singOpening(tract: VocalTract, { opening }: Syllable, start: number) {
  let time = start;
  for (const consonant of opening) {
    const glide = time === start ? 0 : CONSONANT_GLIDE_SECONDS;
    singConsonant(tract, consonant, time, consonant.opening, glide);
    if (consonant.pop) tract.pop(time, consonant.pop);
    time += consonant.opening;
  }
}

/** Diphthongs such as UO glide from the first vowel to the last. */
function singVowels(tract: VocalTract, syllable: Syllable, start: number, end: number) {
  const { opening, firstVowel, lastVowel } = syllable;
  const previous = opening.at(-1);
  tract.move(start, firstVowel, previous?.glide ?? 0, previous?.isSoft ? SOFT : QUICK);
  if (lastVowel !== firstVowel) {
    const seconds = end - start;
    tract.move(start + seconds * 0.35, lastVowel, seconds * 0.35, SOFT);
  }
}

/** @param pace less than 1 is faster than normally, for short syllables */
function singClosing(
  tract: VocalTract,
  { lastVowel, closing }: Syllable,
  start: number,
  pace: number,
  endsWord: boolean,
) {
  const [first] = closing;
  tract.move(start - first.glide, halfwayTo(first, lastVowel), first.glide);
  let time = start;
  for (const consonant of closing) {
    const seconds = consonant.closing * pace;
    singConsonant(tract, consonant, time, seconds, CONSONANT_GLIDE_SECONDS);
    time += seconds;
  }
  const { pop } = closing.at(-1)!;
  if (endsWord && pop) tract.pop(time, pop, LAST_POP_VOLUME);
}

function singConsonant(
  tract: VocalTract,
  { mouth, isTrill, hisses = [] }: Consonant,
  time: number,
  seconds: number,
  glide: number,
) {
  tract.move(time, mouth, glide);
  if (isTrill) tract.trill(time, seconds);
  for (const hiss of hisses) tract.hiss(time, hiss, seconds);
}

/**
 * The tongue and lips start moving towards the consonant already during the vowel. The lowest
 * formant follows later than the others, because it drops only when the mouth closes.
 */
function halfwayTo({ mouth }: Consonant, vowel: Mouth): Mouth {
  const towards = (index: 0 | 1 | 2, share: number) =>
    vowel.formants[index] + (mouth.formants[index] - vowel.formants[index]) * share;
  return { formants: [towards(0, 0.3), towards(1, 0.6), towards(2, 0.6)], levels: vowel.levels };
}

const sum = (numbers: readonly number[]) => numbers.reduce((total, number) => total + number, 0);
