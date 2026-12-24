/**
 * Songs are written in a small text notation (see src/songs/kulkuset.ts for an example).
 * defineSong() turns the notation into data the game can play and reports mistakes clearly.
 */
import { parseChord, parseNote, type Chord } from './harmony.ts';
import { STEPS_PER_BAR } from './structure.ts';

/** The tree has room for this many ornaments, and every phrase can earn one. */
export const MAX_PHRASES = 16;

/** Hits closer than this would be within each other's timing window at high tempos. */
const MIN_STEPS_BETWEEN_HITS = 2;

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
  readonly phrases: readonly Phrase[];
}

export interface Phrase {
  /** Words split into syllables: [['HY', 'VÄÄ'], ['JOU', 'LUA']]. */
  readonly words: readonly (readonly string[])[];
  readonly syllables: readonly string[];
  /** Tells about each syllable whether it is the last one of its word. */
  readonly endsWord: readonly boolean[];
  /** The step (0–15) on which each syllable is sung. */
  readonly hits: readonly number[];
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

interface PhraseNotation {
  lyrics: string;
  rhythm: string;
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
      inContext(`phrase ${index + 1} "${line.lyrics}"`, () => parsePhrase(line)),
    ),
  };
}

function parsePhrase({ lyrics, rhythm }: PhraseNotation): Phrase {
  const words = splitWords(lyrics.toUpperCase()).map((word) => word.split('-'));
  const syllables = words.flat();
  if (syllables.includes('')) throw new Error('has an empty syllable');

  const hits = parseRhythm(rhythm);
  if (hits.length !== syllables.length) {
    throw new Error(`has ${syllables.length} syllables but ${hits.length} hits`);
  }
  const endsWord = words.flatMap((word) => word.map((_, index) => index === word.length - 1));
  return { words, syllables, endsWord, hits };
}

function parseRhythm(rhythm: string): number[] {
  const steps = [...rhythm.replaceAll(' ', '')];
  assertFullBar(steps);
  const hits: number[] = [];
  steps.forEach((symbol, step) => {
    if (symbol === '.') return;
    if (symbol !== 'x') throw new Error(`unknown rhythm symbol "${symbol}"`);
    const previous = hits.at(-1);
    if (previous !== undefined && step - previous < MIN_STEPS_BETWEEN_HITS) {
      throw new Error(`hits must be at least ${MIN_STEPS_BETWEEN_HITS} steps apart`);
    }
    hits.push(step);
  });
  return hits;
}

/** Reads one bar of chords: 'C' lasts the whole bar, 'F-C' changes in the middle. */
function parseChordBar(bar: string): Chord[] {
  const names = bar.split('-');
  if (STEPS_PER_BAR % names.length !== 0) throw new Error(`cannot divide a bar into "${bar}"`);
  return names.map(parseChord);
}

function parseMelodyBar(bar: string): MelodyNote[] {
  const steps = splitWords(bar);
  assertFullBar(steps);
  return steps.flatMap((name, step) => (name === '.' ? [] : [{ step, midi: parseNote(name) }]));
}

function assertFullBar(steps: readonly string[]) {
  if (steps.length !== STEPS_PER_BAR) {
    throw new Error(`expected ${STEPS_PER_BAR} steps, got ${steps.length}`);
  }
}

function splitWords(text: string): string[] {
  const words = text.trim().split(/\s+/);
  if (words[0] === '') throw new Error('is empty');
  return words;
}
