/**
 * The throat and mouth during one syllable: the sound of the vocal cords goes through one filter
 * for each resonance (formant) of the mouth, and noise makes hisses and pops.
 */
import type { AudioEngine } from './AudioEngine.ts';
import type { Mouth, Noise } from './speechSounds.ts';
import { buzz, growl } from './vocalCords.ts';

export interface Voice {
  readonly volume: number;
  /** A smaller head has higher formants. */
  readonly formantScale: number;
  readonly isGrowl?: boolean;
  /** Flattens the peaks of the voice, so that the words are heard over a loud band. */
  readonly distortion?: number;
}

/** The sharpness of each resonance. A growl has one more, because it is so noisy. */
const FORMANT_QUALITIES = [7, 10, 10];
const GROWL_QUALITIES = [9, 13, 13, 13];
const FORMANT_GAIN = 3.35;
/** The highest resonance of a growl stays in place and is as loud as the third. */
const TOP_FORMANT = 3600;

/** The tongue strikes this often in a trilled R. */
const TRILL_SECONDS = 0.038;
const POP_SECONDS = 0.07;

/** How fast the resonances get louder or quieter, in seconds. */
export const QUICK = 0.01;
export const SOFT = 0.03;

export class VocalTract {
  private readonly engine: AudioEngine;
  private readonly voice: Voice;
  private readonly pitch: number;
  private readonly output: GainNode;
  private readonly tongue: GainNode;
  private readonly resonances: { frequency: AudioParam; level: AudioParam }[];

  /** @param pitch in hertz */
  constructor(engine: AudioEngine, voice: Voice, pitch: number, start: number, end: number) {
    this.engine = engine;
    this.voice = voice;
    this.pitch = pitch;

    this.output = engine.outputGain(true);
    this.output.gain.setValueAtTime(voice.volume, start);
    this.tongue = engine.gain(1);
    const { isGrowl, distortion } = voice;
    let lips: AudioNode = this.output;
    if (distortion) {
      lips = engine.distortion(distortion, 1 / distortion);
      lips.connect(this.output);
    }
    this.resonances = (isGrowl ? GROWL_QUALITIES : FORMANT_QUALITIES).map((q) => {
      const filter = engine.filter({ type: 'bandpass', frequency: 1000, q });
      const level = engine.gain(0);
      this.tongue.connect(filter);
      filter.connect(level);
      level.connect(lips);
      return { frequency: filter.frequency, level: level.gain };
    });
    const makeSound = isGrowl ? growl : buzz;
    makeSound(engine, { pitch, start, end }, this.tongue);
  }

  /**
   * @param glide how long the formants take to reach the new position, 0 jumps there at once
   * @param fade how long the levels take
   */
  move(time: number, mouth: Mouth, glide: number, fade = QUICK) {
    const formants = [...mouth.formants, TOP_FORMANT];
    const levels = [...mouth.levels, mouth.levels[2]];
    this.resonances.forEach(({ frequency, level }, index) => {
      let target = formants[index] * this.voice.formantScale;
      // Nothing can be heard below the pitch, so a hum has to move up with it.
      if (index === 0 && levels[1] < 0.3) target = Math.max(target, this.pitch);
      if (glide === 0) frequency.setValueAtTime(target, time);
      // Settles gradually, and is almost there after three time constants.
      else frequency.setTargetAtTime(target, time, glide / 3);
      level.setTargetAtTime(levels[index] * FORMANT_GAIN, time, fade / 3);
    });
  }

  /** The tongue strikes the roof of the mouth, which cuts the voice for a moment. */
  trill(time: number, seconds: number) {
    const strikes = Math.max(1, Math.round(seconds / TRILL_SECONDS));
    for (let strike = 0; strike < strikes; strike++) {
      const at = time + (strike * seconds) / strikes;
      this.tongue.gain.setTargetAtTime(0.08, at, 0.003);
      this.tongue.gain.setTargetAtTime(1, at + 0.016, 0.004);
    }
  }

  hiss(time: number, noise: Noise, seconds: number) {
    this.noise(time, noise, { duration: seconds + 0.03, attack: seconds * 0.8 });
  }

  pop(time: number, noise: Noise, volume = 1) {
    this.noise(time, noise, { duration: POP_SECONDS, attack: 0.001 }, volume);
  }

  private noise(
    time: number,
    { type, frequency, q, volume }: Noise,
    shape: { duration: number; attack: number },
    loudness = 1,
  ) {
    this.engine.noise(
      time,
      { type, frequency: frequency * this.voice.formantScale, q },
      { ...shape, peak: volume * this.voice.volume * loudness },
    );
  }

  fadeOut(from: number, to: number) {
    this.output.gain.setValueAtTime(this.voice.volume, from);
    this.output.gain.linearRampToValueAtTime(0.0001, to);
  }
}
