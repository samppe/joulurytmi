/**
 * The songs of the two-button part. Unlike the sung songs, they are free in form: a list of
 * sections, each with its own tempo, guitars, drums and buttons.
 *
 * defineMetalSong() turns the notation into lists of timed events and reports mistakes clearly.
 */
import { parseNote } from './harmony.ts';
import { STEPS_PER_BAR, STEPS_PER_BEAT, secondsPerStep } from './structure.ts';

export type Lane = 'left' | 'right';
export type Drum = 'kick' | 'snare' | 'hiHat' | 'crash' | 'stick';

export interface MetalSongNotation {
  title: string;
  composer: string;
  sections: SectionNotation[];
}

export interface SectionNotation {
  bars: number;
  /** Beats per minute, or the tempo at the beginning and at the end of the section. */
  tempo: number | [number, number];
  drums: keyof typeof DRUM_PATTERNS;
  /**
   * Notes and their lengths in steps: 'E2:4 e2:2 -:2', or 'E2:2/3' for a triplet. A capital letter is a ringing power chord,
   * a small letter a short muted note and a hyphen a rest. Repeated until the section ends, like
   * the lead and the buttons.
   */
  riff: string;
  /** The melody guitar, in the same notation. */
  lead?: string;
  /** The melody guitar picks every note again on every step. */
  tremolo?: boolean;
  /** One character per step: L, R, B for both, or a dot. Spaces are ignored. */
  buttons?: string;
}

export interface MetalSong {
  readonly title: string;
  readonly composer: string;
  readonly buttons: readonly ButtonNote[];
  readonly riff: readonly GuitarNote[];
  readonly lead: readonly GuitarNote[];
  readonly drums: readonly DrumHit[];
  /** The time of every step, for finding out the beat when the tempo changes. */
  readonly stepTimes: readonly number[];
  /** Seconds, including the ringing of the last chord. */
  readonly duration: number;
}

export interface ButtonNote {
  readonly time: number;
  readonly lane: Lane;
}

export interface GuitarNote {
  readonly time: number;
  readonly duration: number;
  readonly midi: number;
  readonly isMuted: boolean;
}

export interface DrumHit {
  readonly time: number;
  readonly drum: Drum;
  /** Quieter than the hits on the beat. */
  readonly isSoft: boolean;
}

/**
 * One bar each: x is a hit and o a soft hit. The hits that fall between the notes of the melody are
 * soft in the fast patterns. If they were as loud as the others, the drums would seem to be out of
 * time with the melody.
 */
const DRUM_PATTERNS = {
  silent: {},
  march: { kick: 'x.......x.......', snare: '....x.......x...', hiHat: 'x...x...x...x...' },
  rock: { kick: 'x..x..x.x..x..x.', snare: '....x.......x...', hiHat: 'x.x.x.x.x.x.x.x.' },
  gallop: { kick: 'x.xxx.xxx.xxx.xx', snare: '....x.......x...', hiHat: 'x.x.x.x.x.x.x.x.' },
  polka: { kick: 'x...x...x...x...', snare: '..x...x...x...x.', hiHat: 'x.x.x.x.x.x.x.x.' },
  fastPolka: {
    kick: 'x.x.x.x.x.x.x.x.',
    snare: '..x...x...x...x.',
    hiHat: 'x.x.x.x.x.x.x.x.',
    crash: 'x.......x.......',
  },
  thrash: { kick: 'x.x...x.x.x...x.', snare: '....x.......x...', hiHat: 'x.x.x.x.x.x.x.x.' },
  doubleKick: { kick: 'xoxoxoxoxoxoxoxo', snare: '....x.......x...', hiHat: 'x...x...x...x...' },
  blast: { kick: 'xoxoxoxoxoxoxoxo', snare: 'x.x.x.x.x.x.x.x.', hiHat: 'x.x.x.x.x.x.x.x.' },
  half: { kick: 'x.....x...x.....', snare: '........x.......', crash: 'x...x...x...x...' },
  build: { kick: 'x...x...x...x...', snare: 'x.x.x.x.x.x.xxxx' },
  hits: { kick: 'x.......x.......', crash: 'x.......x.......' },
} satisfies Record<string, Partial<Record<Drum, string>>>;

const LANES: Record<string, Lane[]> = { '.': [], L: ['left'], R: ['right'], B: ['left', 'right'] };
/** Presses closer than this in the same lane could be mixed up, or are too fast for a thumb. */
const MIN_SECONDS_IN_LANE = 0.14;
const LAST_CHORD_SECONDS = 2.5;

/** The song begins with a bar of stick clicks. */
export function defineMetalSong({ title, composer, sections }: MetalSongNotation): MetalSong {
  const stepTimes = [0];
  const buttons: ButtonNote[] = [];
  const riff: GuitarNote[] = [];
  const lead: GuitarNote[] = [];
  const drums: DrumHit[] = [];

  const addSteps = (count: number, [from, to]: readonly [number, number]) => {
    for (let i = 0; i < count; i++) {
      const tempo = from + ((to - from) * i) / count;
      stepTimes.push(stepTimes.at(-1)! + secondsPerStep(tempo));
    }
  };

  const [firstTempo] = tempoRange(sections[0]);
  addSteps(STEPS_PER_BAR, [firstTempo, firstTempo]);
  for (let step = 0; step < STEPS_PER_BAR; step += STEPS_PER_BEAT) {
    drums.push({ time: stepTimes[step], drum: 'stick', isSoft: false });
  }

  sections.forEach((section, index) => {
    const fail = (problem: string): never => {
      throw new Error(`${title}, section ${index + 1}: ${problem}`);
    };
    const start = stepTimes.length - 1;
    const stepCount = section.bars * STEPS_PER_BAR;
    addSteps(stepCount, tempoRange(section));
    const timeAt = (step: number) => timeOfStep(stepTimes, start + step);

    for (const { step, length, midi, isMuted } of parseLine(section.riff, stepCount, fail)) {
      const time = timeAt(step);
      riff.push({ time, duration: timeAt(step + length) - time, midi, isMuted });
    }
    for (const { step, length, midi } of parseLine(section.lead ?? '', stepCount, fail)) {
      const pickLength = section.tremolo ? 1 : length;
      for (let i = 0; i < length; i += pickLength) {
        const time = timeAt(step + i);
        const duration = timeAt(step + i + pickLength) - time;
        lead.push({ time, duration, midi, isMuted: false });
      }
    }

    const marks = (section.buttons ?? '').replace(/\s/g, '');
    if (marks.length % STEPS_PER_BAR) fail(`buttons have ${marks.length} steps, not full bars`);
    for (let step = 0; marks && step < stepCount; step++) {
      const mark = marks[step % marks.length];
      const lanes = LANES[mark] ?? fail(`unknown button "${mark}"`);
      for (const lane of lanes) {
        const time = timeAt(step);
        const previous = buttons.findLast((note) => note.lane === lane);
        if (previous && time - previous.time < MIN_SECONDS_IN_LANE) {
          fail(`${lane} button is too fast on step ${step % marks.length}`);
        }
        buttons.push({ time, lane });
      }
    }

    if (section.drums !== 'silent') drums.push({ time: timeAt(0), drum: 'crash', isSoft: false });
    for (const [drum, pattern] of Object.entries(DRUM_PATTERNS[section.drums])) {
      for (let step = 0; step < stepCount; step++) {
        const mark = pattern[step % STEPS_PER_BAR];
        if (mark === '.') continue;
        if (drum === 'crash' && step === 0) continue;
        drums.push({ time: timeAt(step), drum: drum as Drum, isSoft: mark === 'o' });
      }
    }
  });

  const duration = stepTimes.at(-1)! + LAST_CHORD_SECONDS;
  return { title, composer, buttons, riff, lead, drums, stepTimes, duration };
}

/** Steps may be fractions because of triplets. */
function timeOfStep(stepTimes: readonly number[], step: number): number {
  const previous = Math.floor(step);
  if (previous >= stepTimes.length - 1) return stepTimes.at(-1)!;
  const stepSeconds = stepTimes[previous + 1] - stepTimes[previous];
  return stepTimes[previous] + (step - previous) * stepSeconds;
}

/** Three thirds do not add up to exactly one on a computer. */
const withoutRoundingError = (step: number) => {
  const whole = Math.round(step);
  return Math.abs(step - whole) < 1e-6 ? whole : step;
};

/** Position in the song in beats, for dancing. */
export function beatAt({ stepTimes }: MetalSong, time: number): number {
  if (time <= 0) return 0;
  const next = stepTimes.findIndex((stepTime) => stepTime > time);
  if (next < 0) return (stepTimes.length - 1) / STEPS_PER_BEAT;
  const progress = (time - stepTimes[next - 1]) / (stepTimes[next] - stepTimes[next - 1]);
  return (next - 1 + progress) / STEPS_PER_BEAT;
}

const tempoRange = ({ tempo }: SectionNotation): readonly [number, number] =>
  typeof tempo === 'number' ? [tempo, tempo] : tempo;

interface LineNote {
  step: number;
  length: number;
  midi: number;
  isMuted: boolean;
}

/** Repeats the line until the section is full. */
function parseLine(line: string, stepCount: number, fail: (problem: string) => never): LineNote[] {
  const tokens = line.split(/[\s|]+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const notes = tokens.map((token) => {
    const [name, lengthText] = token.split(':');
    const [steps, divisor = 1] = (lengthText ?? '').split('/').map(Number);
    const length = steps / divisor;
    if (!(length > 0 && length < Infinity)) fail(`"${token}" has no length`);
    return { name, length };
  });
  const lineLength = withoutRoundingError(notes.reduce((sum, { length }) => sum + length, 0));
  // A short figure may also be repeated within a bar.
  if (lineLength % STEPS_PER_BAR && STEPS_PER_BAR % lineLength)
    fail(`"${line}" has ${lineLength} steps, not full bars`);

  const result: LineNote[] = [];
  let step = 0;
  for (let i = 0; step < stepCount; i++) {
    const { name, length } = notes[i % notes.length];
    if (name !== '-') {
      const isMuted = name[0] === name[0].toLowerCase();
      result.push({
        step,
        length,
        midi: parseNote(name[0].toUpperCase() + name.slice(1)),
        isMuted,
      });
    }
    step = withoutRoundingError(step + length);
  }
  return result;
}
