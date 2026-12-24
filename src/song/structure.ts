/**
 * How a song is laid out in time. The smallest unit is a step (a sixteenth note).
 *
 *   | intro, 4 bars | call, 1 bar | response, 1 bar | call | response | ... | end
 *                   '--------- one phrase ---------'
 */
import type { Song } from './Song.ts';

export const STEPS_PER_BEAT = 4;
export const STEPS_PER_BAR = 16;
export const STEPS_PER_PHRASE = 2 * STEPS_PER_BAR;
export const INTRO_STEPS = 4 * STEPS_PER_BAR;

export interface PhrasePosition {
  phraseIndex: number;
  /** 0–15 is Santa's call, 16–31 is the player's response. */
  stepInPhrase: number;
}

export const endStep = (song: Song) => INTRO_STEPS + song.phrases.length * STEPS_PER_PHRASE;

export const secondsPerStep = (tempo: number) => 60 / tempo / STEPS_PER_BEAT;

/** Returns null during the intro and after the last phrase. */
export function phraseAt(song: Song, step: number): PhrasePosition | null {
  if (step < INTRO_STEPS || step >= endStep(song)) return null;
  const phraseIndex = Math.floor((step - INTRO_STEPS) / STEPS_PER_PHRASE);
  return { phraseIndex, stepInPhrase: step - phraseStart(phraseIndex) };
}

export const phraseStart = (phraseIndex: number) => INTRO_STEPS + phraseIndex * STEPS_PER_PHRASE;

/** Bars are counted from the end of the intro, so intro bars are negative. */
export const barAt = (step: number) => Math.floor((step - INTRO_STEPS) / STEPS_PER_BAR);

/** Picks from a list that repeats forever in both directions. */
export function cycle<T>(items: readonly T[], index: number): T {
  return items[((index % items.length) + items.length) % items.length];
}
