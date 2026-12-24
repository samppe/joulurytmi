/**
 * Songs are written in a small text notation (see src/songs/kulkuset.ts for an example).
 * defineSong() turns the notation into data the game can play and reports mistakes clearly.
 */
import { parseChord, parseNote, type Chord } from './harmony.ts';
import { parsePhrase, splitWords, type Phrase, type PhraseNotation } from './lyrics.ts';
import { STEPS_PER_BAR } from './structure.ts';

/** The tree has room for this many ornaments, and every phrase can earn one. */
export const MAX_PHRASES = 16;

export interface Song {
  readonly title: string;
  /** Beats per minute on the first round. */
  readonly tempo: number;
  /**
   * If true, the characters sing the melody, and each bar of melody and chords lasts for a whole
   * phrase: Santa sings it and the player repeats it. If false, the melody runs in the background
   * bar by bar, and the characters sing notes of the chords.
   */
  readonly singsMelody: boolean;
  /** The chords of each bar, evenly spread over the bar. Repeated as long as the song lasts. */
  readonly chords: readonly (readonly Chord[])[];
  /** One list of notes per bar, repeated like the chords. */
  readonly melody: readonly (readonly MelodyNote[])[];
  /** Every phrase lasts one bar. */
  readonly phrases: readonly Phrase[];
}

export interface MelodyNote {
  readonly step: number;
  readonly midi: number;
}

export interface SongNotation {
  title: string;
  tempo: number;
  singsMelody?: boolean;
  chords: string;
  melody: string[];
  phrases: PhraseNotation[];
}

/**
 * One line of the song.
 * @param lyrics words with syllables separated by hyphens: 'HY-VÄÄ JOU-LUA'
 * @param rhythm 16 steps where x is a syllable and . is a pause: 'x... x... x... x...'
 */
export const phrase = (lyrics: string, rhythm: string): PhraseNotation => ({ lyrics, rhythm });

export function defineSong(notation: SongNotation): Song {
  const { title, tempo, singsMelody = false } = notation;
  const inContext = <T>(place: string, parse: () => T): T => {
    try {
      return parse();
    } catch (error) {
      throw new Error(`Song "${title}", ${place}: ${(error as Error).message}`);
    }
  };

  const count = notation.phrases.length;
  if (count < 1 || count > MAX_PHRASES) {
    throw new Error(`Song "${title}": expected 1–${MAX_PHRASES} phrases, got ${count}`);
  }
  if (notation.melody.length === 0) {
    throw new Error(`Song "${title}": the melody needs at least one bar`);
  }

  return {
    title,
    tempo,
    singsMelody,
    chords: inContext('chords', () => splitWords(notation.chords).map(parseChordBar)),
    melody: notation.melody.map((bar, index) =>
      inContext(`melody bar ${index + 1}`, () => parseMelodyBar(bar)),
    ),
    phrases: notation.phrases.map((line, index) =>
      inContext(`phrase ${index + 1} "${line.lyrics}"`, () => parseBar(line)),
    ),
  };
}

function parseBar(line: PhraseNotation): Phrase {
  const result = parsePhrase(line);
  if (result.stepCount !== STEPS_PER_BAR) throw new Error('has to last exactly one bar');
  return result;
}

/** Reads one bar of chords: 'C' lasts the whole bar, 'F-C' changes in the middle. */
function parseChordBar(bar: string): Chord[] {
  const names = bar.split('-');
  if (STEPS_PER_BAR % names.length !== 0) throw new Error(`cannot divide a bar into "${bar}"`);
  return names.map(parseChord);
}

function parseMelodyBar(bar: string): MelodyNote[] {
  const steps = splitWords(bar);
  if (steps.length !== STEPS_PER_BAR) {
    throw new Error(`expected ${STEPS_PER_BAR} steps, got ${steps.length}`);
  }
  return steps.flatMap((name, step) => (name === '.' ? [] : [{ step, midi: parseNote(name) }]));
}
