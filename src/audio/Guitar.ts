/**
 * An electric guitar with its own amplifier. The strings stay at full strength until the note
 * ends and the amplifier flattens them, which gives a distorted guitar its long, thick sound.
 */
import { midiToFrequency, type AudioEngine } from './AudioEngine.ts';

const DISTORTION_CURVE = createDistortionCurve();
const GAIN_BEFORE_DISTORTION = 9;
const ATTACK_SECONDS = 0.003;
const RELEASE_SECONDS = 0.025;
/** A palm on the strings stops the note quickly. */
const MUTED_SECONDS = 0.09;
const FIFTH = 7;
const OCTAVE = 12;

export interface GuitarSetup {
  /** -1 is left and 1 is right. */
  pan: number;
  volume: number;
  /** Hundredths of a semitone. Two slightly different guitars sound wider. */
  detune: number;
}

export class Guitar {
  private readonly engine: AudioEngine;
  private readonly strings: GainNode;
  private readonly volume: GainNode;
  private readonly detune: number;

  constructor(engine: AudioEngine, { pan, volume, detune }: GuitarSetup, output: AudioNode) {
    this.engine = engine;
    this.detune = detune;
    const { context } = engine;

    this.strings = engine.gain(GAIN_BEFORE_DISTORTION);
    // Without this the lowest notes would turn into mud.
    const tightness = engine.filter({ type: 'highpass', frequency: 120, q: 0.7 });
    const distortion = context.createWaveShaper();
    distortion.curve = DISTORTION_CURVE;
    distortion.oversample = '2x';
    // The loudspeaker: no very high sounds, and a peak that also a phone can play.
    const presence = engine.filter({ type: 'peaking', frequency: 1900, q: 0.8 });
    presence.gain.value = 5;
    const speaker = engine.filter({ type: 'lowpass', frequency: 4600, q: 0.7 });
    this.volume = engine.gain(volume);
    const panner = context.createStereoPanner();
    panner.pan.value = pan;

    this.strings.connect(tightness);
    tightness.connect(distortion);
    distortion.connect(presence);
    presence.connect(speaker);
    speaker.connect(this.volume);
    this.volume.connect(panner);
    panner.connect(output);
  }

  setVolume(volume: number, time: number) {
    this.volume.gain.setValueAtTime(volume, time);
  }

  playNote(time: number, midi: number, duration: number) {
    this.pick(time, [midi], duration);
  }

  /** The root, the fifth and the octave: neither major nor minor, but heavy. */
  playPowerChord(time: number, root: number, duration: number) {
    this.pick(time, [root, root + FIFTH, root + OCTAVE], duration);
  }

  playMuted(time: number, root: number, duration: number) {
    this.pick(time, [root, root + FIFTH], Math.min(duration, MUTED_SECONDS));
  }

  private pick(time: number, midis: number[], duration: number) {
    const hand = this.engine.context.createGain();
    const release = Math.max(time + ATTACK_SECONDS, time + duration - RELEASE_SECONDS);
    hand.gain.setValueAtTime(0, time);
    hand.gain.linearRampToValueAtTime(1 / midis.length, time + ATTACK_SECONDS);
    hand.gain.setValueAtTime(1 / midis.length, release);
    hand.gain.linearRampToValueAtTime(0, release + RELEASE_SECONDS);
    hand.connect(this.strings);
    for (const midi of midis) {
      const frequency = midiToFrequency(midi);
      const string = this.engine.oscillator(time, 'sawtooth', frequency, duration, hand);
      string.detune.value = this.detune;
    }
  }
}

/** Flattens the peaks of the sound, like an amplifier turned up too loud. */
function createDistortionCurve(): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(2049);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 1024 - 1) * 5);
  return curve;
}
