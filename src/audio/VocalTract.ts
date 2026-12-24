/**
 * The throat and mouth during one syllable: a buzz that goes through one filter for each resonance
 * (formant) of the mouth, and noise for hisses and pops.
 */
import type { AudioEngine } from './AudioEngine.ts';
import type { Mouth, Noise } from './speechSounds.ts';

export interface Voice {
  readonly volume: number;
  /** A smaller head has higher formants. */
  readonly formantScale: number;
}

const FORMANT_QUALITIES = [7, 10, 10];
const FORMANT_GAIN = 3.35;

/**
 * The second, slightly detuned cord makes the voice thicker. It is quieter, because two equal cords
 * would silence each other now and then.
 */
const CORDS = [
  { detune: 0, volume: 0.75 },
  { detune: 9, volume: 0.22 },
];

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
    this.resonances = FORMANT_QUALITIES.map((q) => {
      const filter = engine.filter({ type: 'bandpass', frequency: 1000, q });
      const level = engine.gain(0);
      this.tongue.connect(filter);
      filter.connect(level);
      level.connect(this.output);
      return { frequency: filter.frequency, level: level.gain };
    });
    this.buzz(start, end);
  }

  /** The pitch slides into place and drops at the end, like in speech. */
  private buzz(start: number, end: number) {
    const { engine, pitch } = this;
    for (const { detune, volume } of CORDS) {
      const level = engine.gain(volume);
      level.connect(this.tongue);
      const cord = engine.oscillator(start, 'sawtooth', pitch * 1.12, end - start, level);
      cord.detune.value = detune;
      cord.frequency.exponentialRampToValueAtTime(pitch, start + 0.05);
      cord.frequency.setValueAtTime(pitch, start + Math.max(0.05, (end - start) * 0.6));
      cord.frequency.exponentialRampToValueAtTime(pitch * 0.9, end);
    }
  }

  /**
   * @param glide how long the formants take to reach the new position, 0 jumps there at once
   * @param fade how long the levels take
   */
  move(time: number, { formants, levels }: Mouth, glide: number, fade = QUICK) {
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
