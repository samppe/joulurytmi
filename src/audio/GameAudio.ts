/**
 * Everything the game needs from sound, behind one small interface.
 *
 * Use an instance only for one uninterrupted stretch of playing. When headphones are removed or a
 * call comes in, browsers may leave the old audio connection silent, stuck or distorted, so the
 * game closes it on every pause and continues with a new one.
 */
import { elfPitch, finalChord } from '../song/harmony.ts';
import type { MetalSong } from '../song/MetalSong.ts';
import type { Song } from '../song/Song.ts';
import type { StrumSong } from '../song/StrumSong.ts';
import type { Note } from '../rules/types.ts';
import type { Transformation } from '../story/transformation.ts';
import { Accordion } from './Accordion.ts';
import { AudioEngine } from './AudioEngine.ts';
import { CuePlayer, type Cue } from './CuePlayer.ts';
import { DanceBand } from './DanceBand.ts';
import { Instruments } from './Instruments.ts';
import { MetalBand } from './MetalBand.ts';
import { Sequencer, type SoundOfPhrase } from './Sequencer.ts';
import { ELF_VOICE, Singer } from './Singer.ts';
import { SongClock } from './SongClock.ts';
import { TransformationMusic } from './TransformationMusic.ts';

const ELF_SYLLABLE_SECONDS = 0.24;

/** The last bars of the show: notes and their lengths in beats. */
const ENDING_TUNE = [
  [81, 1],
  [79, 1],
  [77, 1],
  [76, 1],
  [77, 1.5],
  [74, 0.5],
  [69, 2],
  [74, 5],
] as const;
const ENDING_BEAT_SECONDS = 0.62;
const ENDING_CHORD = [50, 57, 62, 65];

interface Band {
  setGuitarsAudible(areAudible: boolean): void;
}

export class GameAudio {
  private readonly engine = new AudioEngine();
  private readonly clock = new SongClock(this.engine);
  private readonly instruments = new Instruments(this.engine);
  private readonly singer = new Singer(this.engine);
  private readonly sequencer = new Sequencer(
    this.engine,
    this.clock,
    this.instruments,
    this.singer,
  );

  /** Plays everything but the sung songs. Null until something starts. */
  private music: { scheduleUpcomingSounds(): void } | null = null;
  /** Null until one of the band's songs starts. */
  private band: Band | null = null;

  /** @param onInterrupted called when the system stops the sound, for example for a phone call */
  constructor(onInterrupted: () => void) {
    this.engine.context.onstatechange = () => {
      if (!this.engine.isRunning) onInterrupted();
    };
  }

  /** Must be called in response to a user gesture. Resolves when the sound is really running. */
  async open() {
    await this.engine.context.resume();
  }

  close() {
    this.engine.context.onstatechange = null;
    // Closing may fail if the system has already taken the device away, which is fine.
    this.engine.context.close().catch(() => {});
  }

  /** @param songTime where to begin, in seconds from the start of the song */
  startSong(song: Song, tempo: number, soundOfPhrase: SoundOfPhrase, songTime = 0) {
    this.clock.start(songTime);
    this.sequencer.start(song, tempo, soundOfPhrase, songTime);
  }

  /** @param time where to begin, in seconds from the start of the transformation */
  startTransformation(transformation: Transformation, time: number) {
    this.clock.start(time);
    const music = new TransformationMusic(
      this.engine,
      this.clock,
      this.instruments,
      transformation,
    );
    music.start(time);
    this.music = music;
  }

  startMetalSong(song: MetalSong, songTime = 0) {
    const band = new MetalBand(this.engine, this.instruments, this.singer);
    this.startBand(band, band.cuesOf(song), songTime);
  }

  startStrumSong(song: StrumSong, songTime = 0) {
    const band = new DanceBand(this.engine, this.instruments);
    this.startBand(band, band.cuesOf(song), songTime);
  }

  private startBand(band: Band, cues: readonly Cue[], songTime: number) {
    this.clock.start(songTime);
    const player = new CuePlayer(this.engine, this.clock, cues);
    player.start(songTime);
    this.music = player;
    this.band = band;
  }

  /** Lets the player hear whether the notes are being hit. */
  setGuitarsAudible(areAudible: boolean) {
    this.band?.setGuitarsAudible(areAudible);
  }

  /** The song was lost in the middle. */
  stopBand() {
    const wasMetal = this.band instanceof MetalBand;
    this.music = null;
    this.band = null;
    if (wasMetal) {
      this.instruments.powerChord(this.engine.now, 28, 1.6, 0.16);
    } else {
      // The air runs out of the accordion.
      const accordion = new Accordion(this.engine, 0.15);
      [65, 64, 62, 61].forEach((midi, index) => {
        accordion.playNote(this.engine.now + index * 0.22, midi, index === 3 ? 0.9 : 0.24);
      });
    }
    this.instruments.crash(this.engine.now, 0.25);
  }

  /** A slow goodbye with the accordion alone. */
  playEnding() {
    const accordion = new Accordion(this.engine, 0.14);
    let time = this.engine.now + 0.6;
    for (const [midi, beats] of ENDING_TUNE) {
      accordion.playNote(time, midi, beats * ENDING_BEAT_SECONDS);
      time += beats * ENDING_BEAT_SECONDS;
    }
    const [, lastBeats] = ENDING_TUNE.at(-1)!;
    const lastSeconds = lastBeats * ENDING_BEAT_SECONDS;
    for (const midi of ENDING_CHORD) {
      accordion.playNote(time - lastSeconds, midi, lastSeconds, 0.45);
    }
  }

  isStuck(): boolean {
    return this.clock.isStuck();
  }

  scheduleUpcomingSteps() {
    this.sequencer.scheduleUpcomingSteps();
    this.music?.scheduleUpcomingSounds();
  }

  songTimeAt(timestamp: number): number {
    return this.clock.songTimeAt(timestamp);
  }

  singAsElf(song: Song, note: Note) {
    const { syllables, endsWord } = song.phrases[note.phraseIndex];
    const index = note.syllableIndex;
    this.singer.sing(
      {
        time: this.engine.now,
        letters: syllables[index],
        midi: elfPitch(song, note.step, index),
        duration: ELF_SYLLABLE_SECONDS,
        endsWord: endsWord[index],
      },
      ELF_VOICE,
    );
  }

  playStrayTap() {
    const time = this.engine.now;
    const output = this.engine.envelope(time, { peak: 0.09, duration: 0.13 });
    const { frequency } = this.engine.oscillator(time, 'square', 150, 0.13, output);
    frequency.exponentialRampToValueAtTime(80, time + 0.12);
  }

  playOrnament(song: Song, golden: boolean) {
    const { root, third } = finalChord(song);
    const base = 84 + root;
    const notes = golden ? [base, base + third, base + 7, base + 12] : [base, base + 7];
    notes.forEach((midi, index) => {
      this.instruments.bell(this.engine.now + index * 0.06, midi, 0.13);
    });
  }

  playResult(song: Song, won: boolean) {
    const { root, third } = finalChord(song);
    const intervals = won ? [12, 12 + third, 19, 24, 19, 24] : [7, 5, 3, 0];
    intervals.forEach((interval, index) => {
      const midi = 60 + root + interval;
      const time = this.engine.now + 0.05 + index * 0.13;
      this.instruments.synth(time, midi, 0.25, 0.08, 'square');
      this.instruments.bell(time, midi + 12, 0.1);
    });
  }
}
