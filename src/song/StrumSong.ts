/** The songs that are strummed: one thumb swipes over the strings and the other holds a chord. */
import {
  layOutSong,
  type BandNote,
  type BandSectionNotation,
  type BandSong,
  type BandSongNotation,
} from './BandSong.ts';
import { parseChord, triad } from './harmony.ts';
import { STEPS_PER_BEAT } from './structure.ts';

export type Direction = 'down' | 'up';
/** The two chord buttons, from left to right. */
export type ChordButton = 'first' | 'second';

export interface StrumSectionNotation extends BandSectionNotation {
  /** One chord for every two beats, such as 'Dm Dm C Dm'. The band plays these. */
  harmony: string;
  /** One character per step: D for down, U for up, or a dot. Spaces are ignored. */
  strums?: string;
  /** One character per beat: the button to hold, 1 or 2, or a dot when the hand is free. */
  chords?: string;
}

export interface StrumSong extends BandSong {
  readonly strums: readonly StrumNote[];
  readonly holds: readonly ChordHold[];
  readonly bass: readonly BandNote[];
  /** Short chords between the notes of the bass. */
  readonly backing: readonly ChordHit[];
}

export interface StrumNote {
  readonly time: number;
  readonly direction: Direction;
  /** Null when any chord will do. */
  readonly chord: ChordButton | null;
  /** What the guitar plays, from the lowest string to the highest. */
  readonly midis: readonly number[];
}

export interface ChordHold {
  readonly start: number;
  readonly end: number;
  readonly chord: ChordButton;
}

export interface ChordHit {
  readonly time: number;
  readonly midis: readonly number[];
}

const DIRECTIONS: Record<string, Direction | null> = { '.': null, D: 'down', U: 'up' };
const CHORD_BUTTONS: Record<string, ChordButton | null> = { '.': null, 1: 'first', 2: 'second' };
/** The hand needs this long to turn around. */
const MIN_SECONDS_BETWEEN_STRUMS = 0.17;
const STEPS_PER_HARMONY = 2 * STEPS_PER_BEAT;
const BASS_OCTAVE = 36;
const GUITAR_OCTAVE = 48;
const BACKING_OCTAVE = 60;
const FIFTH_BELOW = -5;
const OCTAVE = 12;

export function defineStrumSong(notation: BandSongNotation<StrumSectionNotation>): StrumSong {
  const strums: StrumNote[] = [];
  const holds: ChordHold[] = [];
  const bass: BandNote[] = [];
  const backing: ChordHit[] = [];

  const song = layOutSong(notation, (section, { stepCount, timeAt, marksOf, fail }) => {
    const harmony = section.harmony.trim().split(/\s+/).map(parseChord);
    const chordAt = (step: number) =>
      harmony[Math.floor(step / STEPS_PER_HARMONY) % harmony.length];

    // The bass walks between the root and the fifth, and the chords answer it: oom-pah, oom-pah.
    for (let step = 0; step < stepCount; step += STEPS_PER_BEAT) {
      const chord = chordAt(step);
      const isRoot = step % STEPS_PER_HARMONY === 0;
      const midi = BASS_OCTAVE + chord.root + (isRoot ? 0 : FIFTH_BELOW);
      const time = timeAt(step);
      const answerTime = timeAt(step + STEPS_PER_BEAT / 2);
      bass.push({ time, duration: answerTime - time, midi, isMuted: false });
      const midis = triad(chord).map((interval) => BACKING_OCTAVE + interval);
      backing.push({ time: answerTime, midis });
    }

    const buttons = marksOf('chords', section.chords ?? '', STEPS_PER_BEAT).map(
      ({ mark, step }) => {
        const chord = CHORD_BUTTONS[mark];
        if (chord === undefined) fail(`unknown chord button "${mark}"`);
        return { chord, start: timeAt(step), end: timeAt(step + STEPS_PER_BEAT) };
      },
    );
    for (const { chord, start, end } of buttons) {
      if (!chord) continue;
      const previous = holds.at(-1);
      if (previous?.chord === chord && previous.end === start) {
        holds[holds.length - 1] = { ...previous, end };
      } else {
        holds.push({ start, end, chord });
      }
    }

    for (const { mark, step, time } of marksOf('strums', section.strums ?? '')) {
      const direction = DIRECTIONS[mark];
      if (direction === undefined) fail(`unknown strum "${mark}"`);
      if (!direction) continue;
      const previous = strums.at(-1);
      if (previous && time - previous.time < MIN_SECONDS_BETWEEN_STRUMS) {
        fail(`the strum on step ${step} is too fast`);
      }
      const notes = triad(chordAt(step)).map((interval) => GUITAR_OCTAVE + interval);
      const chord = buttons[Math.floor(step / STEPS_PER_BEAT)]?.chord ?? null;
      const midis = [...notes, notes[0] + OCTAVE, notes[1] + OCTAVE];
      strums.push({ time, direction, chord, midis });
    }
  });
  return { ...song, strums, holds, bass, backing };
}
