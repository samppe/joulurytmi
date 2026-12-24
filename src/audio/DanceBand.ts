/** The band of the midsummer dance. The guitar falls almost silent while the player misses notes. */
import type { StrumSong } from '../song/StrumSong.ts';
import { Accordion } from './Accordion.ts';
import type { AudioEngine } from './AudioEngine.ts';
import type { Cue } from './CuePlayer.ts';
import type { Instruments } from './Instruments.ts';
import { TwangGuitar } from './TwangGuitar.ts';

const ACCORDION_VOLUME = 0.15;
const GUITAR_VOLUME = 0.62;
const GUITAR_AFTER_MISS = 0.12;
const BACKING_VOLUME = 0.22;
const BACKING_SECONDS = 0.1;
const SOFT_HIT_VOLUME = 0.55;
/** Lighter drums than in the metal band. */
const DRUM_VOLUME = 0.75;

export class DanceBand {
  private readonly instruments: Instruments;
  private readonly accordion: Accordion;
  private readonly guitar: TwangGuitar;

  constructor(engine: AudioEngine, instruments: Instruments) {
    this.instruments = instruments;
    this.accordion = new Accordion(engine, ACCORDION_VOLUME);
    this.guitar = new TwangGuitar(engine, GUITAR_VOLUME);
  }

  setGuitarsAudible(areAudible: boolean) {
    this.guitar.setVolume(areAudible ? 1 : GUITAR_AFTER_MISS);
  }

  cuesOf(song: StrumSong): Cue[] {
    const lead = song.lead.map(({ time, duration, midi }) => ({
      time,
      play: (at: number) => this.accordion.playNote(at, midi, duration),
    }));
    const backing = song.backing.map(({ time, midis }) => ({
      time,
      play: (at: number) => {
        for (const midi of midis) {
          this.accordion.playNote(at, midi, BACKING_SECONDS, BACKING_VOLUME);
        }
      },
    }));
    const bass = song.bass.map(({ time, duration, midi }) => ({
      time,
      play: (at: number) => this.instruments.bass(at, midi, duration),
    }));
    const strums = song.strums.map(({ time, midis, direction }) => ({
      time,
      play: (at: number) => this.guitar.strum(at, midis, direction),
    }));
    const drums = song.drums.map(({ time, drum, isSoft }) => ({
      time,
      play: (at: number) => {
        const volume = DRUM_VOLUME * (isSoft ? SOFT_HIT_VOLUME : 1);
        if (drum === 'kick') this.instruments.kick(at, 0, volume);
        else this.instruments.hitDrum(drum, at, volume);
      },
    }));
    return [...lead, ...backing, ...bass, ...strums, ...drums];
  }
}
