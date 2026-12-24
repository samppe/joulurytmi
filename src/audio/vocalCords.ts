/** What the throat sounds like before the mouth shapes it into letters: a clean buzz or a growl. */
import type { AudioEngine } from './AudioEngine.ts';

export interface ThroatSound {
  /** In hertz. */
  readonly pitch: number;
  readonly start: number;
  readonly end: number;
}

/**
 * The second, slightly detuned cord makes the voice thicker. It is quieter, because two equal cords
 * would silence each other now and then.
 */
const CORDS = [
  { detune: 0, volume: 0.75 },
  { detune: 9, volume: 0.22 },
];

/** Only long notes have vibrato, and it begins late. The depth is in hundredths of a semitone. */
const VIBRATO = { rate: 5.5, depth: 60, begins: 0.2, shortestNote: 0.6 };

export function buzz(engine: AudioEngine, sound: ThroatSound, mouth: AudioNode) {
  const { pitch, start, end } = sound;
  const vibrato = end - start > VIBRATO.shortestNote ? engine.gain(VIBRATO.depth) : null;
  if (vibrato) {
    const from = start + VIBRATO.begins;
    engine.oscillator(from, 'sine', VIBRATO.rate, end - from, vibrato);
  }
  for (const { detune, volume } of CORDS) {
    const level = engine.gain(volume);
    level.connect(mouth);
    const cord = engine.oscillator(start, 'sawtooth', pitch, end - start, level);
    cord.detune.value = detune;
    vibrato?.connect(cord.detune);
    bend(cord.frequency, sound);
  }
}

/** The pitch slides into place and drops at the end, like in speech. */
function bend(frequency: AudioParam, { pitch, start, end }: ThroatSound) {
  frequency.setValueAtTime(pitch * 1.12, start);
  frequency.exponentialRampToValueAtTime(pitch, start + 0.05);
  frequency.setValueAtTime(pitch, start + Math.max(0.05, (end - start) * 0.6));
  frequency.exponentialRampToValueAtTime(pitch * 0.9, end);
}

/**
 * A growl shakes the whole throat and not only the vocal cords. The pulses come in small bursts
 * where the first one is the strongest, no two pulses are alike, and most of the sound is noise.
 * That is how O. Nieto describes the voices of metal singers in "Voice Transformations for Extreme
 * Vocal Effects" (2008).
 */
const PULSES_IN_BURST = { fewest: 2, most: 4 };
const LATER_PULSES = 0.6;
/** How much the strength and the timing of the pulses vary. */
const UNEVENNESS = 0.6;
const JITTER = 0.08;
/** Each pulse blows some air through the throat, which takes this many seconds. */
const BREATH_VOLUME = 1.8;
const BREATH_SECONDS = 0.002;
/** A longer time makes the growl darker. */
const DARKNESS_SECONDS = 0.0001;

/** The growl is drawn only once. Every syllable plays a random part of it at its own speed. */
const DRAWN_PITCH = 150;
const DRAWN_SECONDS = 2;
let drawnGrowl: AudioBuffer | null = null;

export function growl({ context }: AudioEngine, sound: ThroatSound, mouth: AudioNode) {
  drawnGrowl ??= drawGrowl(context);
  const throat = context.createBufferSource();
  throat.buffer = drawnGrowl;
  throat.loop = true;
  bend(throat.playbackRate, { ...sound, pitch: sound.pitch / DRAWN_PITCH });
  throat.connect(mouth);
  throat.start(sound.start, Math.random() * DRAWN_SECONDS);
  throat.stop(sound.end + 0.05);
}

function drawGrowl(context: BaseAudioContext): AudioBuffer {
  const { sampleRate } = context;
  const buffer = context.createBuffer(1, DRAWN_SECONDS * sampleRate, sampleRate);
  const samples = buffer.getChannelData(0);
  const breathFade = Math.exp(-1 / (BREATH_SECONDS * sampleRate));
  const smoothness = Math.exp(-1 / (DARKNESS_SECONDS * sampleRate));
  let sample = 0;
  let breath = 0;
  let nextPulse = 0;
  let pulsesLeft = 0;

  for (let i = 0; i < samples.length; i++) {
    if (i >= nextPulse) {
      const isFirst = pulsesLeft === 0;
      if (isFirst) pulsesLeft = Math.round(between(PULSES_IN_BURST.fewest, PULSES_IN_BURST.most));
      pulsesLeft--;
      const strength = (isFirst ? 1 : LATER_PULSES) * between(1 - UNEVENNESS, 1 + UNEVENNESS);
      sample += strength;
      breath = Math.max(breath, strength * BREATH_VOLUME);
      nextPulse += (sampleRate / DRAWN_PITCH) * between(1 - JITTER, 1 + JITTER);
    }
    sample = sample * smoothness + breath * between(-1, 1);
    samples[i] = sample;
    breath *= breathFade;
  }
  return buffer;
}

const between = (low: number, high: number) => low + Math.random() * (high - low);
