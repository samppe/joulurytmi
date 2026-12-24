/** The band. Every instrument is synthesized, there are no recordings. */
import { midiToFrequency, type AudioEngine } from './AudioEngine.ts';

export class Instruments {
  private readonly engine: AudioEngine;

  constructor(engine: AudioEngine) {
    this.engine = engine;
  }

  kick(time: number) {
    const output = this.engine.envelope(time, { peak: 0.75, duration: 0.25 });
    const { frequency } = this.engine.oscillator(time, 'sine', 150, 0.25, output);
    frequency.exponentialRampToValueAtTime(42, time + 0.12);
  }

  snare(time: number, volume = 1) {
    this.engine.noise(
      time,
      { type: 'highpass', frequency: 1500, q: 0.7 },
      { peak: 0.3 * volume, duration: 0.16, attack: 0.001, reverb: true },
    );
    const body = this.engine.envelope(time, { peak: 0.3 * volume, duration: 0.1 });
    this.engine.oscillator(time, 'triangle', 190, 0.1, body);
  }

  hiHat(time: number) {
    this.engine.noise(
      time,
      { type: 'highpass', frequency: 8000, q: 0.7 },
      { peak: 0.1, duration: 0.05, attack: 0.001 },
    );
  }

  /** Two quick high rattles. */
  sleighBells(time: number, volume: number) {
    this.engine.noise(
      time,
      { type: 'bandpass', frequency: 7200, q: 6 },
      { peak: volume * 2, duration: 0.12, attack: 0.002, reverb: true },
    );
    this.engine.noise(
      time + 0.025,
      { type: 'bandpass', frequency: 9400, q: 8 },
      { peak: volume, duration: 0.08, attack: 0.002 },
    );
  }

  bass(time: number, midi: number, duration: number) {
    const filter = this.engine.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + duration);
    filter.connect(this.engine.envelope(time, { peak: 0.34, duration }));
    this.engine.oscillator(time, 'sawtooth', midiToFrequency(midi), duration, filter);
  }

  /** A plain synthesizer note, like on an old game console. */
  synth(time: number, midi: number, duration: number, volume: number, type: OscillatorType) {
    const output = this.engine.envelope(time, {
      peak: volume,
      duration,
      attack: 0.005,
      reverb: true,
    });
    this.engine.oscillator(time, type, midiToFrequency(midi), duration, output);
  }

  bell(time: number, midi: number, volume: number) {
    const duration = 0.5;
    const frequency = midiToFrequency(midi);
    const output = this.engine.envelope(time, {
      peak: volume,
      duration,
      attack: 0.002,
      reverb: true,
    });
    this.engine.oscillator(time, 'sine', frequency, duration, output);
    // A slightly mistuned overtone makes the tone metallic.
    const overtone = this.engine.gain(0.35);
    overtone.connect(output);
    this.engine.oscillator(time, 'sine', frequency * 3.01, duration, overtone);
  }
}
