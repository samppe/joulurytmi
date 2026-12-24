/** A clean electric guitar with an echo, like in the Finnish instrumental hits of the 1960s. */
import type { Direction } from '../song/StrumSong.ts';
import { midiToFrequency, type AudioEngine } from './AudioEngine.ts';

/** The pick reaches the next string this much later. */
const STRING_DELAY_SECONDS = 0.011;
const RINGING_SECONDS = 0.5;
const ECHO = { seconds: 0.13, level: 0.32, feedback: 0.3 };

export class TwangGuitar {
  private readonly engine: AudioEngine;
  private readonly volume: GainNode;

  constructor(engine: AudioEngine, volume: number) {
    this.engine = engine;
    const output = engine.outputGain(true);
    output.gain.value = volume;
    this.volume = engine.gain(1);
    this.volume.connect(output);

    const echo = engine.context.createDelay(1);
    echo.delayTime.value = ECHO.seconds;
    const echoLevel = engine.gain(ECHO.level);
    const feedback = engine.gain(ECHO.feedback);
    this.volume.connect(echo);
    echo.connect(echoLevel);
    echoLevel.connect(output);
    echo.connect(feedback);
    feedback.connect(echo);
  }

  setVolume(volume: number) {
    this.volume.gain.setTargetAtTime(volume, this.engine.now, 0.012);
  }

  /** @param midis from the lowest string to the highest */
  strum(time: number, midis: readonly number[], direction: Direction) {
    // Down is towards the high strings.
    const strings = direction === 'down' ? midis : midis.toReversed();
    strings.forEach((midi, index) => this.pick(time + index * STRING_DELAY_SECONDS, midi));
  }

  private pick(time: number, midi: number) {
    const string = this.engine.context.createGain();
    string.gain.setValueAtTime(0.0001, time);
    string.gain.linearRampToValueAtTime(0.2, time + 0.003);
    string.gain.exponentialRampToValueAtTime(0.0001, time + RINGING_SECONDS);
    string.connect(this.volume);
    const tone = this.engine.filter({ type: 'lowpass', frequency: 3800, q: 1.5 });
    tone.frequency.setValueAtTime(3800, time);
    tone.frequency.exponentialRampToValueAtTime(700, time + RINGING_SECONDS * 0.7);
    tone.connect(string);
    this.engine.oscillator(time, 'sawtooth', midiToFrequency(midi), RINGING_SECONDS, tone);
  }
}
