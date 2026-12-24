/** Plays the two-button songs. The guitars fall almost silent while the player is missing notes. */
import type { MetalSong } from '../song/MetalSong.ts';
import type { AudioEngine } from './AudioEngine.ts';
import type { Cue } from './CuePlayer.ts';
import { Guitar } from './Guitar.ts';
import type { Instruments } from './Instruments.ts';

const RHYTHM_GUITAR_VOLUME = 0.17;
const LEAD_GUITAR_VOLUME = 0.2;
const GUITARS_AFTER_MISS = 0.2;
const SOFT_HIT_VOLUME = 0.55;
const OCTAVE = 12;

export class MetalBand {
  private readonly engine: AudioEngine;
  private readonly instruments: Instruments;
  private readonly guitars: GainNode;
  private readonly rhythmGuitars: readonly Guitar[];
  private readonly leadGuitar: Guitar;

  constructor(engine: AudioEngine, instruments: Instruments) {
    this.engine = engine;
    this.instruments = instruments;
    this.guitars = engine.outputGain(true);
    const rhythm = { volume: RHYTHM_GUITAR_VOLUME };
    this.rhythmGuitars = [
      new Guitar(engine, { ...rhythm, pan: -0.8, detune: -5 }, this.guitars),
      new Guitar(engine, { ...rhythm, pan: 0.8, detune: 6 }, this.guitars),
    ];
    const lead = { pan: 0.1, volume: LEAD_GUITAR_VOLUME, detune: 0 };
    this.leadGuitar = new Guitar(engine, lead, this.guitars);
  }

  setGuitarsAudible(areAudible: boolean) {
    const level = areAudible ? 1 : GUITARS_AFTER_MISS;
    this.guitars.gain.setTargetAtTime(level, this.engine.now, 0.012);
  }

  cuesOf(song: MetalSong): Cue[] {
    const riff = song.riff.map(({ time, duration, midi, isMuted }) => ({
      time,
      play: (at: number) => {
        for (const guitar of this.rhythmGuitars) {
          if (isMuted) guitar.playMuted(at, midi, duration);
          else guitar.playPowerChord(at, midi, duration);
        }
        this.instruments.bass(at, midi - OCTAVE, Math.max(duration, 0.2));
      },
    }));
    const lead = song.lead.map(({ time, duration, midi }) => ({
      time,
      play: (at: number) => this.leadGuitar.playNote(at, midi, duration),
    }));
    const drums = song.drums.map(({ time, drum, isSoft }) => ({
      time,
      play: (at: number) => this.instruments.hitDrum(drum, at, isSoft ? SOFT_HIT_VOLUME : 1),
    }));
    return [...riff, ...lead, ...drums];
  }
}
