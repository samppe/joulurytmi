/** Words that are sung in a rhythm. Both the sung songs and the vocals of the band use these. */
import { STEPS_PER_BAR } from './structure.ts';

/** Syllables closer than this would be within each other's timing window at high tempos. */
const MIN_STEPS_BETWEEN_HITS = 2;

export interface Phrase {
  /** Words split into syllables: [['HY', 'VÄÄ'], ['JOU', 'LUA']]. */
  readonly words: readonly (readonly string[])[];
  readonly syllables: readonly string[];
  /** Tells about each syllable whether it is the last one of its word. */
  readonly endsWord: readonly boolean[];
  /** The step on which each syllable is sung. */
  readonly hits: readonly number[];
  readonly stepCount: number;
}

export interface PhraseNotation {
  /** Words with syllables separated by hyphens: 'HY-VÄÄ JOU-LUA'. */
  lyrics: string;
  /** Steps where x is a syllable and . is a pause: 'x... x... x... x...'. */
  rhythm: string;
}

export function parsePhrase({ lyrics, rhythm }: PhraseNotation): Phrase {
  const words = splitWords(lyrics.toUpperCase()).map((word) => word.split('-'));
  const syllables = words.flat();
  if (syllables.includes('')) throw new Error('has an empty syllable');

  const { hits, stepCount } = parseRhythm(rhythm);
  if (hits.length !== syllables.length) {
    throw new Error(`has ${syllables.length} syllables but ${hits.length} hits`);
  }
  const endsWord = words.flatMap((word) => word.map((_, index) => index === word.length - 1));
  return { words, syllables, endsWord, hits, stepCount };
}

function parseRhythm(rhythm: string): Pick<Phrase, 'hits' | 'stepCount'> {
  const steps = [...rhythm.replace(/[\s|]/g, '')];
  if (steps.length === 0 || steps.length % STEPS_PER_BAR) {
    throw new Error(`has ${steps.length} steps, not full bars`);
  }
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
  return { hits, stepCount: steps.length };
}

export function splitWords(text: string): string[] {
  const words = text.trim().split(/\s+/);
  if (words[0] === '') throw new Error('is empty');
  return words;
}
