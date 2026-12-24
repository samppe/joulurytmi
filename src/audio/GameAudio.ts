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
import type { Note } from '../rules/types.ts';
import { AudioEngine } from './AudioEngine.ts';
import { FinaleMusic } from './FinaleMusic.ts';
import { Instruments } from './Instruments.ts';
import { MetalBand } from './MetalBand.ts';
import { Sequencer, type SoundOfPhrase } from './Sequencer.ts';
import { ELF_VOICE, Singer } from './Singer.ts';
import { SongClock } from './SongClock.ts';

const ELF_SYLLABLE_SECONDS = 0.24;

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
  private readonly finaleMusic = new FinaleMusic(this.engine, this.clock, this.instruments);

  /** Null until a two-button song starts. */
  private metalBand: MetalBand | null = null;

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
  startTransformation(time: number) {
    this.clock.start(time);
    this.finaleMusic.start(time);
  }

  startMetalSong(song: MetalSong, songTime = 0) {
    this.clock.start(songTime);
    this.metalBand = new MetalBand(this.engine, this.clock, this.instruments);
    this.metalBand.start(song, songTime);
  }

  /** Lets the player hear whether the notes are being hit. */
  setGuitarsAudible(areAudible: boolean) {
    this.metalBand?.setGuitarsAudible(areAudible);
  }

  /** The song was lost in the middle. */
  stopMetalSong() {
    this.metalBand = null;
    this.instruments.powerChord(this.engine.now, 28, 1.6, 0.16);
    this.instruments.crash(this.engine.now, 0.25);
  }

  isStuck(): boolean {
    return this.clock.isStuck();
  }

  scheduleUpcomingSteps() {
    this.sequencer.scheduleUpcomingSteps();
    this.finaleMusic.scheduleUpcomingSounds();
    this.metalBand?.scheduleUpcomingSounds();
  }

  songTimeAt(timestamp: number): number {
    return this.clock.songTimeAt(timestamp);
  }

  singAsElf(song: Song, note: Note) {
    const syllable = song.phrases[note.phraseIndex].syllables[note.syllableIndex];
    const pitch = elfPitch(song, note.step, note.syllableIndex);
    this.singer.sing(this.engine.now, syllable, pitch, ELF_SYLLABLE_SECONDS, ELF_VOICE);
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
