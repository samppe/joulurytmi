/**
 * The words of the two-button songs. Santa growls and the elf sings, and nobody has to write a
 * melody for them: Santa follows the riff and the elf follows the lead guitar.
 */
import type { BandNote } from './BandSong.ts';
import { parsePhrase, type Phrase } from './lyrics.ts';
import { STEPS_PER_BAR } from './structure.ts';

export type Vocalist = 'santa' | 'elf';

export interface VocalNotation {
  /** Nobody during a rest. */
  singers: Vocalist[];
  lyrics: string;
  rhythm: string;
}

export interface VocalLine {
  readonly singers: readonly Vocalist[];
  readonly words: Phrase['words'];
  /** One for each syllable. */
  readonly notes: readonly VocalNote[];
  /** From the first syllable to the end of the last one. */
  readonly start: number;
  readonly end: number;
}

export interface VocalNote {
  readonly time: number;
  readonly duration: number;
  /** In capitals, such as JOU. */
  readonly letters: string;
  readonly endsWord: boolean;
  /** What each of the singers sings, if the line is theirs. */
  readonly midi: Readonly<Record<Vocalist, number>>;
}

type Line = (lyrics: string, rhythm: string) => VocalNotation;

/** A line that Santa growls. The notation is the same as in phrase(), but there can be more bars. */
export const santa: Line = (lyrics, rhythm) => ({ singers: ['santa'], lyrics, rhythm });
/** A line that the elf sings. */
export const elf: Line = (lyrics, rhythm) => ({ singers: ['elf'], lyrics, rhythm });
export const both: Line = (lyrics, rhythm) => ({ singers: ['santa', 'elf'], lyrics, rhythm });
/** Only the band plays. */
export const rest = (bars: number): VocalNotation => ({
  singers: [],
  lyrics: '',
  rhythm: '.'.repeat(bars * STEPS_PER_BAR),
});

/** A syllable ends slightly before the next one begins, so that it can be told apart. */
const SYLLABLE_SHARE = 0.9;
const LONGEST_SYLLABLE_SECONDS = 1.2;
/** The elf never has to sing lower than this. */
const LOWEST_ELF_MIDI = 54;
const OCTAVE = 12;

/** The part of the song in which the lines are sung. */
interface Accompaniment {
  readonly riff: readonly BandNote[];
  readonly lead: readonly BandNote[];
  readonly stepCount: number;
  timeAt(step: number): number;
  fail(problem: string): never;
}

/** Places the lines one after another from the beginning of the section. */
export function layOutVocals(
  notation: readonly VocalNotation[],
  { riff, lead, stepCount, timeAt, fail }: Accompaniment,
): VocalLine[] {
  const elfMelody = singable(lead.length > 0 ? lead : riff);
  const lines: VocalLine[] = [];
  let start = 0;
  for (const { singers, lyrics, rhythm } of notation) {
    if (singers.length === 0) {
      start += rhythm.length;
      continue;
    }
    const phrase = readPhrase(lyrics, rhythm, fail);
    const end = start + phrase.stepCount;
    if (end > stepCount) fail(`there is no room for "${lyrics}"`);
    const notes = phrase.syllables.map((letters, index): VocalNote => {
      const time = timeAt(start + phrase.hits[index]);
      const nextTime = timeAt(start + (phrase.hits[index + 1] ?? phrase.stepCount));
      return {
        time,
        duration: Math.min((nextTime - time) * SYLLABLE_SHARE, LONGEST_SYLLABLE_SECONDS),
        letters,
        endsWord: phrase.endsWord[index],
        midi: { santa: pitchAt(riff, time), elf: pitchAt(elfMelody, time) },
      };
    });
    const last = notes.at(-1)!;
    const span = { start: notes[0].time, end: last.time + last.duration };
    lines.push({ singers, words: phrase.words, notes, ...span });
    start = end;
  }
  return lines;
}

function readPhrase(lyrics: string, rhythm: string, fail: (problem: string) => never): Phrase {
  try {
    return parsePhrase({ lyrics, rhythm });
  } catch (error) {
    return fail(`"${lyrics}" ${(error as Error).message}`);
  }
}

/** Moves the melody by whole octaves as low as the elf can sing. */
function singable(notes: readonly BandNote[]): BandNote[] {
  const lowest = Math.min(...notes.map(({ midi }) => midi));
  const octaves = Math.ceil((LOWEST_ELF_MIDI - lowest) / OCTAVE);
  return notes.map((note) => ({ ...note, midi: note.midi + octaves * OCTAVE }));
}

/** The note that is sounding, so any rhythm can be sung to the same melody. */
function pitchAt(notes: readonly BandNote[], time: number): number {
  const sounding = notes.findLast((note) => note.time <= time + 0.001) ?? notes[0];
  return sounding.midi;
}
