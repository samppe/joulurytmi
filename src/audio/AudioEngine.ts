/** The Web Audio setup shared by every sound: mixing, reverb and the basic sound sources. */

const OUTPUT_LEVEL = 0.7;
const MASTER_LEVEL = 0.72;
const REVERB_LEVEL = 0.22;
const REVERB_SECONDS = 0.9;
const NOISE_SECONDS = 1;
/** Sources are stopped slightly after their envelope has faded out, to avoid clicks. */
const RELEASE_MARGIN = 0.05;
/** Exponential ramps cannot reach zero. */
const SILENCE = 0.0001;

export interface Envelope {
  peak: number;
  duration: number;
  attack?: number;
  reverb?: boolean;
}

export interface NoiseFilter {
  type: BiquadFilterType;
  frequency: number;
  q: number;
}

export class AudioEngine {
  readonly context: AudioContext;
  private readonly output: GainNode;
  private readonly reverbInput: GainNode;
  private readonly noiseBuffer: AudioBuffer;

  /** Must be created in response to a user gesture, otherwise browsers keep it silent. */
  constructor() {
    playEvenWhenPhoneIsMuted();
    this.context = new AudioContext({ latencyHint: 'interactive' });

    const compressor = this.context.createDynamicsCompressor();
    compressor.threshold.value = -14;
    compressor.ratio.value = 5;
    const master = this.gain(MASTER_LEVEL);
    compressor.connect(master);
    master.connect(this.context.destination);

    this.output = this.gain(OUTPUT_LEVEL);
    this.output.connect(compressor);

    this.noiseBuffer = this.createNoise(1, NOISE_SECONDS, () => 1);
    const reverb = this.context.createConvolver();
    reverb.buffer = this.createNoise(2, REVERB_SECONDS, (progress) => (1 - progress) ** 3);
    this.reverbInput = this.gain(REVERB_LEVEL);
    this.reverbInput.connect(reverb);
    reverb.connect(compressor);
  }

  get now(): number {
    return this.context.currentTime;
  }

  get isRunning(): boolean {
    return this.context.state === 'running';
  }

  /** Delay between scheduling a sound and hearing it, in seconds. */
  get latency(): number {
    return Math.min(this.context.outputLatency || this.context.baseLatency || 0, 0.4);
  }

  gain(level: number): GainNode {
    const node = this.context.createGain();
    node.gain.value = level;
    return node;
  }

  /** A volume control connected to the speakers, and optionally to the reverb. */
  outputGain(reverb = false): GainNode {
    const node = this.context.createGain();
    node.connect(this.output);
    if (reverb) node.connect(this.reverbInput);
    return node;
  }

  /** An output whose volume rises quickly to the peak and then fades out. */
  envelope(time: number, { peak, duration, attack = 0.004, reverb }: Envelope): GainNode {
    const node = this.outputGain(reverb);
    const fadeOut = Math.max(duration, attack + 0.01);
    node.gain.setValueAtTime(SILENCE, time);
    node.gain.linearRampToValueAtTime(peak, time + attack);
    node.gain.exponentialRampToValueAtTime(SILENCE, time + fadeOut);
    return node;
  }

  oscillator(
    time: number,
    type: OscillatorType,
    frequency: number,
    duration: number,
    destination: AudioNode,
  ): OscillatorNode {
    const node = this.context.createOscillator();
    node.type = type;
    node.frequency.setValueAtTime(frequency, time);
    node.connect(destination);
    node.start(time);
    node.stop(time + duration + RELEASE_MARGIN);
    return node;
  }

  /** Filtered noise: the raw material of drums, bells and consonants. */
  noise(time: number, filter: NoiseFilter, envelope: Envelope) {
    const destination = this.envelope(time, envelope);
    const source = this.context.createBufferSource();
    source.buffer = this.noiseBuffer;
    source.loop = true;
    const filterNode = this.filter(filter);
    source.connect(filterNode);
    filterNode.connect(destination);
    // A random starting point keeps repeated hits from sounding identical.
    source.start(time, Math.random() * 0.8);
    source.stop(time + envelope.duration + RELEASE_MARGIN);
  }

  filter({ type, frequency, q }: NoiseFilter): BiquadFilterNode {
    const node = this.context.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    return node;
  }

  /** Flattens the peaks of the sound, like an amplifier turned up too loud. */
  distortion(drive: number, level = 1): WaveShaperNode {
    const node = this.context.createWaveShaper();
    const curve = new Float32Array(2049);
    for (let i = 0; i < curve.length; i++) curve[i] = level * Math.tanh((i / 1024 - 1) * drive);
    node.curve = curve;
    node.oversample = '2x';
    return node;
  }

  private createNoise(channels: number, seconds: number, level: (progress: number) => number) {
    const length = Math.floor(this.context.sampleRate * seconds);
    const buffer = this.context.createBuffer(channels, length, this.context.sampleRate);
    for (let channel = 0; channel < channels; channel++) {
      const samples = buffer.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        samples[i] = (Math.random() * 2 - 1) * level(i / length);
      }
    }
    return buffer;
  }
}

export const midiToFrequency = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** iPhones silence web pages with the mute switch unless they ask to be treated as playback. */
function playEvenWhenPhoneIsMuted() {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'playback';
}
