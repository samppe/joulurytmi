/** The band. Every instrument is synthesized, there are no recordings. */
import type { Drum } from '../song/BandSong.ts';
import { midiToFrequency, type AudioEngine } from './AudioEngine.ts';
import { Guitar } from './Guitar.ts';

/** The pieces of breaking ice: delays in seconds and pitches. */
const ICE_SPLINTERS = [
  [0, 2600],
  [0.05, 1700],
  [0.11, 3400],
  [0.24, 2100],
  [0.42, 2900],
  [0.7, 1500],
] as const;

export class Instruments {
  private readonly engine: AudioEngine;
  /** Created when it is needed for the first time. */
  private electricGuitar: Guitar | null = null;

  constructor(engine: AudioEngine) {
    this.engine = engine;
  }

  /** @param weight 0 is a light drum; larger values up to 1 add a deep boom */
  kick(time: number, weight = 0, volume = 1) {
    if (weight > 0) {
      const boom = this.engine.envelope(time, { peak: 0.3 * weight * volume, duration: 0.32 });
      const pitch = this.engine.oscillator(time, 'triangle', 95, 0.32, boom).frequency;
      pitch.exponentialRampToValueAtTime(34, time + 0.2);
    }
    const output = this.engine.envelope(time, { peak: 0.75 * volume, duration: 0.25 });
    const { frequency } = this.engine.oscillator(time, 'sine', 150, 0.25, output);
    frequency.exponentialRampToValueAtTime(42, time + 0.12);
  }

  /** Short and clicky, so that fast double kicks stay clear also on a phone. */
  metalKick(time: number, volume = 1) {
    const output = this.engine.envelope(time, {
      peak: 0.6 * volume,
      duration: 0.14,
      attack: 0.001,
    });
    const { frequency } = this.engine.oscillator(time, 'sine', 190, 0.14, output);
    frequency.exponentialRampToValueAtTime(48, time + 0.06);
    this.engine.noise(
      time,
      { type: 'bandpass', frequency: 3600, q: 1.2 },
      { peak: 0.35 * volume, duration: 0.022, attack: 0.001 },
    );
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

  /** The drums of the band's songs. */
  hitDrum(drum: Drum, time: number, volume: number) {
    switch (drum) {
      case 'kick':
        this.metalKick(time, volume);
        break;
      case 'snare':
        this.snare(time, 1.1 * volume);
        break;
      case 'hiHat':
        this.hiHat(time);
        break;
      case 'crash':
        this.crash(time, 0.2);
        break;
      case 'stick':
        this.stickClick(time);
        break;
    }
  }

  hiHat(time: number) {
    this.engine.noise(
      time,
      { type: 'highpass', frequency: 8000, q: 0.7 },
      { peak: 0.1, duration: 0.05, attack: 0.001 },
    );
  }

  crash(time: number, volume: number) {
    this.engine.noise(
      time,
      { type: 'highpass', frequency: 4200, q: 0.5 },
      { peak: volume, duration: 1.5, attack: 0.002, reverb: true },
    );
  }

  stickClick(time: number) {
    const output = this.engine.envelope(time, { peak: 0.4, duration: 0.05, reverb: true });
    this.engine.oscillator(time, 'square', 1900, 0.05, output);
  }

  /** One gust that rises slowly and fades away. */
  wind(time: number, frequency: number, duration: number) {
    this.engine.noise(
      time,
      { type: 'bandpass', frequency, q: 3 },
      { peak: 0.5, duration, attack: duration * 0.45, reverb: true },
    );
  }

  /** A drop of water falls into a bucket. */
  drip(time: number, midi: number) {
    const frequency = midiToFrequency(midi);
    const output = this.engine.envelope(time, { peak: 0.3, duration: 0.16, reverb: true });
    const drop = this.engine.oscillator(time, 'sine', frequency * 0.7, 0.16, output).frequency;
    drop.exponentialRampToValueAtTime(frequency * 1.4, time + 0.07);
  }

  /** A deep boom and splinters around it. */
  iceCrack(time: number) {
    this.kick(time, 1);
    this.crash(time, 0.16);
    const rumble = { peak: 0.6, duration: 1.3, attack: 0.01, reverb: true };
    this.engine.noise(time, { type: 'lowpass', frequency: 240, q: 1 }, rumble);
    for (const [delay, frequency] of ICE_SPLINTERS) {
      const splinter = { peak: 0.5, duration: 0.06, attack: 0.001, reverb: true };
      this.engine.noise(time + delay, { type: 'bandpass', frequency, q: 2 }, splinter);
    }
  }

  /** One note of a distorted guitar. */
  guitarNote(time: number, midi: number, duration: number, volume: number) {
    this.guitarWithVolume(volume, time).playNote(time, midi, duration);
  }

  powerChord(time: number, root: number, duration: number, volume: number) {
    this.guitarWithVolume(volume, time).playPowerChord(time, root, duration);
  }

  private guitarWithVolume(volume: number, time: number): Guitar {
    const setup = { pan: 0, volume, detune: 0 };
    this.electricGuitar ??= new Guitar(this.engine, setup, this.engine.outputGain(true));
    this.electricGuitar.setVolume(volume, time);
    return this.electricGuitar;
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
