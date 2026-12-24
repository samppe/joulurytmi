/**
 * Sings any Finnish syllable. A buzzing voice is shaped by filters placed at the resonances
 * (formants) of the syllable's vowels, and the first consonant is a short burst of noise.
 */
import { midiToFrequency, type AudioEngine } from './AudioEngine.ts';

/** The two lowest formants of each vowel in hertz. */
const VOWEL_FORMANTS: Record<string, readonly [number, number]> = {
  A: [720, 1150],
  E: [500, 1850],
  I: [310, 2250],
  O: [480, 850],
  U: [330, 700],
  Y: [310, 1850],
  Ä: [750, 1600],
  Ö: [480, 1450],
};
/** The third formant is nearly the same in every vowel. */
const THIRD_FORMANT = 2800;
const FORMANT_FILTERS = [
  { level: 1, q: 7 },
  { level: 0.6, q: 10 },
  { level: 0.22, q: 10 },
];
const FORMANT_GAIN = 2.4;

export interface Voice {
  volume: number;
  /** A smaller head has higher formants. */
  formantScale: number;
}
export const SANTA_VOICE: Voice = { volume: 0.95, formantScale: 1 };
export const ELF_VOICE: Voice = { volume: 0.75, formantScale: 1.25 };

export class Singer {
  private readonly engine: AudioEngine;

  constructor(engine: AudioEngine) {
    this.engine = engine;
  }

  sing(time: number, syllable: string, midi: number, duration: number, voice: Voice) {
    const vowels = [...syllable].filter((letter) => letter in VOWEL_FORMANTS);
    const firstVowel = VOWEL_FORMANTS[vowels[0] ?? 'O'];
    const lastVowel = VOWEL_FORMANTS[vowels.at(-1) ?? 'O'];

    this.consonant(time, syllable[0], firstVowel[1] * voice.formantScale);
    const vowelStart = time + (syllable.startsWith('H') ? 0.025 : 0.008);
    const output = this.voiceOutput(vowelStart, duration, voice.volume);
    const buzz = this.engine.gain(0.5);
    FORMANT_FILTERS.forEach(({ level, q }, index) => {
      const filter = this.engine.context.createBiquadFilter();
      const filterLevel = this.engine.gain(level * FORMANT_GAIN);
      filter.type = 'bandpass';
      filter.Q.value = q;
      // Diphthongs such as UO glide from the first vowel to the last.
      const from = (firstVowel[index] ?? THIRD_FORMANT) * voice.formantScale;
      const to = (lastVowel[index] ?? THIRD_FORMANT) * voice.formantScale;
      filter.frequency.setValueAtTime(from, vowelStart + duration * 0.35);
      filter.frequency.linearRampToValueAtTime(to, vowelStart + duration * 0.7);
      buzz.connect(filter);
      filter.connect(filterLevel);
      filterLevel.connect(output);
    });
    this.vocalCords(vowelStart, midiToFrequency(midi), duration, buzz);
  }

  private consonant(time: number, letter: string, breathFrequency: number) {
    if (letter === 'H') {
      this.engine.noise(
        time,
        { type: 'bandpass', frequency: breathFrequency, q: 1.5 },
        { peak: 0.35, duration: 0.07, attack: 0.01 },
      );
    } else if ('SR'.includes(letter)) {
      this.engine.noise(
        time,
        { type: 'highpass', frequency: 4500, q: 0.7 },
        { peak: 0.16, duration: 0.07, attack: 0.008 },
      );
    } else if ('TKPG'.includes(letter)) {
      this.engine.noise(
        time,
        { type: 'bandpass', frequency: letter === 'P' ? 900 : 2800, q: 1 },
        { peak: 0.5, duration: 0.025, attack: 0.001 },
      );
    }
  }

  /** Holds the volume for most of the syllable, unlike the envelope of an instrument. */
  private voiceOutput(time: number, duration: number, volume: number): GainNode {
    const output = this.engine.outputGain(true);
    output.gain.setValueAtTime(0.0001, time);
    output.gain.linearRampToValueAtTime(volume, time + 0.015);
    output.gain.setValueAtTime(volume, time + duration * 0.6);
    output.gain.linearRampToValueAtTime(0.0001, time + duration);
    return output;
  }

  /** Two detuned oscillators that slide into the pitch and drop at the end, like speech. */
  private vocalCords(time: number, pitch: number, duration: number, destination: AudioNode) {
    for (const detune of [-6, 7]) {
      const cord = this.engine.oscillator(time, 'sawtooth', pitch * 1.12, duration, destination);
      cord.detune.value = detune;
      cord.frequency.exponentialRampToValueAtTime(pitch, time + 0.05);
      cord.frequency.setValueAtTime(pitch, time + duration * 0.6);
      cord.frequency.exponentialRampToValueAtTime(pitch * 0.9, time + duration);
    }
  }
}
