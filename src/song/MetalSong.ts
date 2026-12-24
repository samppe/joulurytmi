/** The songs that are played with two buttons. */
import {
  layOutSong,
  type BandNote,
  type BandSectionNotation,
  type BandSong,
  type BandSongNotation,
} from './BandSong.ts';
import { layOutVocals, type VocalLine, type VocalNotation } from './vocals.ts';

export type Lane = 'left' | 'right';

export interface SectionNotation extends BandSectionNotation {
  /**
   * Notes and their lengths like in the melody. A capital letter is a ringing power chord and a
   * small letter a short muted note.
   */
  riff: string;
  /** One character per step: L, R, B for both, or a dot. Spaces are ignored. */
  buttons?: string;
  /** Lines that are sung one after another from the beginning of the section, without repeating. */
  vocals?: VocalNotation[];
}

export interface MetalSong extends BandSong {
  readonly buttons: readonly ButtonNote[];
  readonly riff: readonly BandNote[];
  readonly vocals: readonly VocalLine[];
}

export interface ButtonNote {
  readonly time: number;
  readonly lane: Lane;
}

const LANES: Record<string, Lane[]> = { '.': [], L: ['left'], R: ['right'], B: ['left', 'right'] };
/** Presses closer than this in the same lane could be mixed up, or are too fast for a thumb. */
const MIN_SECONDS_IN_LANE = 0.14;

export function defineMetalSong(notation: BandSongNotation<SectionNotation>): MetalSong {
  const buttons: ButtonNote[] = [];
  const riff: BandNote[] = [];
  const vocals: VocalLine[] = [];
  const song = layOutSong(notation, (section, layout) => {
    const { notesOf, marksOf, fail } = layout;
    const accompaniment = { riff: notesOf(section.riff), lead: notesOf(section.lead ?? '') };
    riff.push(...accompaniment.riff);
    vocals.push(...layOutVocals(section.vocals ?? [], { ...layout, ...accompaniment }));
    for (const { mark, step, time } of marksOf('buttons', section.buttons ?? '')) {
      for (const lane of LANES[mark] ?? fail(`unknown button "${mark}"`)) {
        const previous = buttons.findLast((note) => note.lane === lane);
        if (previous && time - previous.time < MIN_SECONDS_IN_LANE) {
          fail(`${lane} button is too fast on step ${step}`);
        }
        buttons.push({ time, lane });
      }
    }
  });
  return { ...song, buttons, riff, vocals };
}
