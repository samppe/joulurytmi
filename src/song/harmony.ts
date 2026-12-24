/** Chords, note names and the pitches the characters sing. Pitches are MIDI note numbers. */
import type { Song } from './Song.ts';
import { barAt, cycle } from './structure.ts';

export interface Chord {
  /** Semitones from C, moved below C when that keeps voices in a comfortable range. */
  readonly root: number;
  /** Semitones from the root to the third: 4 in a major chord, 3 in a minor chord. */
  readonly third: number;
}

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const HIGHEST_ROOT = 5;
const FIFTH = 7;
const OCTAVE = 12;
const SANTA_BASE_PITCH = 48;

/** Reads chords such as C, F#, Bb and Am. */
export function parseChord(name: string): Chord {
  const match = /^([A-G][#b]?)(m?)$/.exec(name);
  if (!match) throw new Error(`unknown chord "${name}"`);
  const semitone = parsePitchClass(match[1]);
  return {
    root: semitone > HIGHEST_ROOT ? semitone - OCTAVE : semitone,
    third: match[2] ? 3 : 4,
  };
}

/** Reads notes such as E5 and F#4. C4 is the middle C. */
export function parseNote(name: string): number {
  const match = /^([A-G][#b]?)(\d)$/.exec(name);
  if (!match) throw new Error(`unknown note "${name}"`);
  return parsePitchClass(match[1]) + OCTAVE * (Number(match[2]) + 1);
}

function parsePitchClass(name: string): number {
  const accidental = name[1] === '#' ? 1 : name[1] === 'b' ? -1 : 0;
  return SEMITONES[name[0]] + accidental;
}

export const chordAt = (song: Song, step: number): Chord => cycle(song.chords, barAt(step));

export const triad = ({ root, third }: Chord): number[] => [root, root + third, root + FIFTH];

/** The pitch of a syllable: consecutive syllables wander through the notes of the chord. */
export function santaPitch(song: Song, step: number, syllableIndex: number): number {
  const { root, third } = chordAt(song, step);
  const intervals = [0, third, FIFTH, third, 0, FIFTH, OCTAVE];
  return SANTA_BASE_PITCH + root + cycle(intervals, syllableIndex);
}

export const elfPitch = (song: Song, step: number, syllableIndex: number): number =>
  santaPitch(song, step, syllableIndex) + OCTAVE;
