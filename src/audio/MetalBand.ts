/** Plays the two-button songs. The guitars fall almost silent while the player is missing notes. */
import type { Drum, MetalSong } from '../song/MetalSong.ts';
import type { AudioEngine } from './AudioEngine.ts';
import { Guitar } from './Guitar.ts';
import type { Instruments } from './Instruments.ts';
import type { SongClock } from './SongClock.ts';

const LOOKAHEAD_SECONDS = 0.18;
const LATE_LIMIT_SECONDS = 0.02;
const RHYTHM_GUITAR_VOLUME = 0.17;
const LEAD_GUITAR_VOLUME = 0.2;
const GUITARS_AFTER_MISS = 0.2;
const SOFT_HIT_VOLUME = 0.55;
const OCTAVE = 12;

interface Cue {
  readonly time: number;
  play(audioTime: number): void;
}

export class MetalBand {
  private readonly engine: AudioEngine;
  private readonly clock: SongClock;
  private readonly instruments: Instruments;
  private readonly guitars: GainNode;
  private readonly rhythmGuitars: readonly Guitar[];
  private readonly leadGuitar: Guitar;
  private cues: readonly Cue[] = [];
  private nextCue = 0;

  constructor(engine: AudioEngine, clock: SongClock, instruments: Instruments) {
    this.engine = engine;
    this.clock = clock;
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

  /** @param songTime where to begin, in seconds from the start of the song */
  start(song: MetalSong, songTime: number) {
    this.cues = this.createCues(song);
    const next = this.cues.findIndex((cue) => cue.time >= songTime);
    this.nextCue = next < 0 ? this.cues.length : next;
  }

  /** Call often. Schedules the sounds that are about to be heard. */
  scheduleUpcomingSounds() {
    if (!this.engine.isRunning) return;
    for (; this.nextCue < this.cues.length; this.nextCue++) {
      const cue = this.cues[this.nextCue];
      const audioTime = this.clock.startTime + cue.time;
      if (audioTime > this.engine.now + LOOKAHEAD_SECONDS) return;
      if (audioTime > this.engine.now - LATE_LIMIT_SECONDS) cue.play(audioTime);
    }
  }

  setGuitarsAudible(areAudible: boolean) {
    const level = areAudible ? 1 : GUITARS_AFTER_MISS;
    this.guitars.gain.setTargetAtTime(level, this.engine.now, 0.012);
  }

  private createCues(song: MetalSong): Cue[] {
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
      play: (at: number) => this.hitDrum(drum, at, isSoft ? SOFT_HIT_VOLUME : 1),
    }));
    return [...riff, ...lead, ...drums].sort((a, b) => a.time - b.time);
  }

  private hitDrum(drum: Drum, time: number, volume: number) {
    switch (drum) {
      case 'kick':
        this.instruments.metalKick(time, volume);
        break;
      case 'snare':
        this.instruments.snare(time, 1.1 * volume);
        break;
      case 'hiHat':
        this.instruments.hiHat(time);
        break;
      case 'crash':
        this.instruments.crash(time, 0.2);
        break;
      case 'stick':
        this.instruments.stickClick(time);
        break;
    }
  }
}
