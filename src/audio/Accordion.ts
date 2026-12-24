/** An accordion: two reeds that are slightly out of tune with each other, and a deeper one. */
import { midiToFrequency, type AudioEngine } from './AudioEngine.ts';

const ATTACK_SECONDS = 0.016;
const RELEASE_SECONDS = 0.04;
/** Hundredths of a semitone. The difference makes the tone tremble. */
const REEDS = [
  { type: 'sawtooth', detune: -8, octave: 0, level: 0.5 },
  { type: 'sawtooth', detune: 9, octave: 0, level: 0.5 },
  { type: 'square', detune: 0, octave: -1, level: 0.28 },
] as const;

export class Accordion {
  private readonly engine: AudioEngine;
  private readonly bellows: BiquadFilterNode;

  constructor(engine: AudioEngine, volume: number) {
    this.engine = engine;
    this.bellows = engine.filter({ type: 'lowpass', frequency: 3400, q: 0.6 });
    const output = engine.outputGain(true);
    output.gain.value = volume;
    this.bellows.connect(output);
  }

  playNote(time: number, midi: number, duration: number, volume = 1) {
    const key = this.engine.context.createGain();
    // A small gap separates repeated notes.
    const release = Math.max(time + ATTACK_SECONDS, time + duration * 0.9 - RELEASE_SECONDS);
    key.gain.setValueAtTime(0, time);
    key.gain.linearRampToValueAtTime(volume, time + ATTACK_SECONDS);
    key.gain.setValueAtTime(volume * 0.85, release);
    key.gain.linearRampToValueAtTime(0, release + RELEASE_SECONDS);
    key.connect(this.bellows);
    for (const { type, detune, octave, level } of REEDS) {
      const reed = this.engine.gain(level);
      reed.connect(key);
      const frequency = midiToFrequency(midi + octave * 12);
      this.engine.oscillator(time, type, frequency, duration, reed).detune.value = detune;
    }
  }
}
