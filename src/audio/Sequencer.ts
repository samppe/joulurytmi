/** Plays the song: decides what each instrument does on each step. */
import { chordAt, finalChord, melodyAt, santaPitch, triad } from '../song/harmony.ts';
import type { Song } from '../song/Song.ts';
import {
  INTRO_STEPS,
  STEPS_PER_BAR,
  STEPS_PER_BEAT,
  endStep,
  phraseAt,
  secondsPerStep,
} from '../song/structure.ts';
import type { Sound } from '../story/looks.ts';
import type { AudioEngine } from './AudioEngine.ts';
import type { Instruments } from './Instruments.ts';
import { SANTA_VOICE, type Singer } from './Singer.ts';
import type { SongClock } from './SongClock.ts';

/**
 * Sounds are handed to the browser this much in advance. That keeps the timing exact and leaves time
 * for the consonants that are sung before the beat.
 */
const LOOKAHEAD_SECONDS = 0.18;
const LATE_LIMIT_SECONDS = 0.02;

/** The bells start alone, the band joins after two bars. */
const BAND_ENTERS_AT = 2 * STEPS_PER_BAR;
const COUNT_IN_AT = INTRO_STEPS - STEPS_PER_BAR;

const KICK_STEPS = [0, 7, 10];
const SNARE_STEPS = [4, 12];
const PAD_STEPS = [6, 14];
/** Step within the bar → semitones above the chord's root. */
const BASS_LINE = new Map([
  [0, 0],
  [3, 0],
  [6, 12],
  [8, 0],
  [10, 7],
  [14, 10],
]);
const BASS_OCTAVE = 36;
const PAD_OCTAVE = 60;
const GUITAR_OCTAVE = 48;
/** Steps of the response's last beat, when the hints ask for a double kick. */
const DOUBLE_KICK_STEPS = [28, 29, 30, 31];

/** The melody rests during the third group of four phrases, for variety. */
const PHRASES_PER_SECTION = 4;
const SECTION_WITHOUT_MELODY = 2;

const LONGEST_SYLLABLE_SECONDS = 0.42;

/** Tells what the band sounds like. The index is negative during the intro. */
export type SoundOfPhrase = (phraseIndex: number) => Sound;

export class Sequencer {
  private readonly engine: AudioEngine;
  private readonly clock: SongClock;
  private readonly instruments: Instruments;
  private readonly singer: Singer;
  private song: Song | null = null;
  private soundOfPhrase: SoundOfPhrase | null = null;
  private stepSeconds = 0;
  private nextStep = 0;

  constructor(engine: AudioEngine, clock: SongClock, instruments: Instruments, singer: Singer) {
    this.engine = engine;
    this.clock = clock;
    this.instruments = instruments;
    this.singer = singer;
  }

  /** @param songTime where to begin, in seconds from the start of the song */
  start(song: Song, tempo: number, soundOfPhrase: SoundOfPhrase, songTime: number) {
    this.soundOfPhrase = soundOfPhrase;
    this.song = song;
    this.stepSeconds = secondsPerStep(tempo);
    this.nextStep = Math.ceil(songTime / this.stepSeconds);
  }

  /** Call often. Schedules the steps that are about to be heard. */
  scheduleUpcomingSteps() {
    if (!this.engine.isRunning) return;
    while (this.song) {
      const time = this.clock.startTime + this.nextStep * this.stepSeconds;
      if (time >= this.engine.now + LOOKAHEAD_SECONDS) return;
      // Steps missed while the page was in the background are skipped, not played all at once.
      if (time > this.engine.now - LATE_LIMIT_SECONDS)
        this.playStep(this.song, this.nextStep, time);
      if (this.nextStep === endStep(this.song)) this.song = null;
      this.nextStep++;
    }
  }

  private playStep(song: Song, step: number, time: number) {
    const lastPhrase = song.phrases.length - 1;
    const isIntro = step < INTRO_STEPS;
    const phraseIndex = phraseAt(song, step)?.phraseIndex ?? (isIntro ? -1 : lastPhrase);
    const sound = this.soundOfPhrase!(phraseIndex);
    if (step === endStep(song)) {
      this.playFinalChord(song, time, sound);
      return;
    }
    if (step >= BAND_ENTERS_AT) this.playDrumsAndBass(song, step, time, sound);
    this.playBells(step, time);
    this.playPad(song, step, time);
    this.playMelody(song, step, time);
    this.playCountIn(step, time);
    this.singCall(song, step, time);
  }

  private playDrumsAndBass(song: Song, step: number, time: number, sound: Sound) {
    const stepInBar = step % STEPS_PER_BAR;
    if (KICK_STEPS.includes(stepInBar)) this.instruments.kick(time, sound.drumWeight);
    if (SNARE_STEPS.includes(stepInBar)) this.instruments.snare(time);

    const isLastStepOfFourBars = step % (4 * STEPS_PER_BAR) === 4 * STEPS_PER_BAR - 1;
    if (isLastStepOfFourBars) this.instruments.snare(time, 0.4);

    const stepInPhrase = phraseAt(song, step)?.stepInPhrase ?? 0;
    if (sound.doubleKick && DOUBLE_KICK_STEPS.includes(stepInPhrase)) {
      this.instruments.kick(time, sound.drumWeight, 0.6);
    }

    const interval = BASS_LINE.get(stepInBar);
    if (interval !== undefined) {
      const { root } = chordAt(song, step);
      const pitch = BASS_OCTAVE + root + interval;
      const duration = this.stepSeconds * 1.7;
      if (sound.rhythmGuitar > 0) {
        const volume = 0.12 * sound.rhythmGuitar;
        this.instruments.powerChord(time, GUITAR_OCTAVE + root, duration, volume);
      } else if (sound.bassDistortion > 0) {
        this.instruments.guitarNote(time, pitch, duration, 0.1 * sound.bassDistortion);
      }
      this.instruments.bass(time, pitch, duration);
    }
  }

  private playBells(step: number, time: number) {
    const stepInBeat = step % STEPS_PER_BEAT;
    if (stepInBeat === 0) this.instruments.sleighBells(time, 0.13);
    if (stepInBeat === 2) {
      this.instruments.sleighBells(time, 0.07);
      if (step >= BAND_ENTERS_AT) this.instruments.hiHat(time);
    }
  }

  private playPad(song: Song, step: number, time: number) {
    if (!PAD_STEPS.includes(step % STEPS_PER_BAR)) return;
    for (const interval of triad(chordAt(song, step))) {
      this.instruments.synth(time, PAD_OCTAVE + interval, this.stepSeconds * 1.4, 0.028, 'square');
    }
  }

  private playMelody(song: Song, step: number, time: number) {
    const position = phraseAt(song, step);
    const section = position ? Math.floor(position.phraseIndex / PHRASES_PER_SECTION) : 0;
    if (section === SECTION_WITHOUT_MELODY) return;

    // Quieter during the response, so that the player hears their own rhythm.
    const isResponse = position !== null && position.stepInPhrase >= STEPS_PER_BAR;
    const volume = isResponse ? 0.045 : 0.09;
    for (const note of melodyAt(song, step)) {
      if (note.step === step % STEPS_PER_BAR) this.instruments.bell(time, note.midi, volume);
    }
  }

  /** Four beeps before the first phrase, the last one higher. */
  private playCountIn(step: number, time: number) {
    if (step < COUNT_IN_AT || step >= INTRO_STEPS || step % STEPS_PER_BEAT !== 0) return;
    const isLast = step === INTRO_STEPS - STEPS_PER_BEAT;
    this.instruments.synth(time, isLast ? 84 : 79, 0.09, 0.09, 'square');
  }

  private singCall(song: Song, step: number, time: number) {
    const position = phraseAt(song, step);
    if (!position || position.stepInPhrase >= STEPS_PER_BAR) return;
    const { hits, syllables, endsWord } = song.phrases[position.phraseIndex];
    const index = hits.indexOf(position.stepInPhrase);
    if (index < 0) return;

    const stepsToNext = (hits[index + 1] ?? STEPS_PER_BAR) - hits[index];
    const duration = Math.min(stepsToNext * this.stepSeconds * 0.85, LONGEST_SYLLABLE_SECONDS);
    const midi = santaPitch(song, step, index);
    this.singer.sing(
      { time, letters: syllables[index], midi, duration, endsWord: endsWord[index] },
      SANTA_VOICE,
    );
  }

  private playFinalChord(song: Song, time: number, sound: Sound) {
    const chord = finalChord(song);
    const pitches = triad(chord).map((interval) => PAD_OCTAVE + interval);
    for (const midi of [pitches[0] - 12, ...pitches, pitches[0] + 12]) {
      this.instruments.synth(time, midi, 2.2, 0.16, 'triangle');
    }
    if (sound.finalChordGuitar > 0) {
      this.instruments.powerChord(time, pitches[0] - 24, 1.8, 0.14 * sound.finalChordGuitar);
    }
    this.instruments.kick(time, sound.drumWeight);
    this.instruments.sleighBells(time, 0.3);
    this.instruments.bell(time, pitches[0] + 24, 0.2);
  }
}
