/** The words that are being sung, colored syllable by syllable. */
import type { RhythmRound } from '../rules/RhythmRound.ts';
import type { NoteResult } from '../rules/types.ts';
import { STEPS_PER_BAR } from '../song/structure.ts';
import type { VocalLine } from '../song/vocals.ts';
import { COLORS } from './colors.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { drawText, letterWidth, textWidth } from './PixelFont.ts';

const SCALE = 2;
const ROW_HEIGHT = 24;
const SINGER_COLORS = { santa: COLORS.pink, elf: COLORS.lightBlue };
const RESULT_COLORS: Record<NoteResult, string> = {
  pending: COLORS.paper,
  good: '#80e8ff',
  perfect: COLORS.yellow,
  missed: '#8c84a0',
};

/** The words of the band are shown this much before they are sung, and stay for a moment after. */
const LEAD_SECONDS = 0.8;
const LINGER_SECONDS = 0.4;

type Word = readonly string[];

export function drawLyrics(
  context: CanvasRenderingContext2D,
  layout: ScreenLayout,
  round: Readonly<RhythmRound>,
  phraseIndex: number,
  stepInPhrase: number,
) {
  const { words, hits } = round.song.phrases[phraseIndex];
  const notes = round.notes.filter((note) => note.phraseIndex === phraseIndex);
  const isPlayersTurn = stepInPhrase >= STEPS_PER_BAR;
  const syllableColor = (index: number) => {
    if (isPlayersTurn) return RESULT_COLORS[notes[index].result];
    return stepInPhrase >= hits[index] ? COLORS.pink : COLORS.paper;
  };

  const rows = wrapWords(words, layout);
  const lastRowY = layout.height - layout.safeBottom - (layout.isPortrait ? 52 : 24);
  drawRows(context, layout, rows, lastRowY - (rows.length - 1) * ROW_HEIGHT, syllableColor);
}

/** The line that the band is singing or is just about to sing. */
export function vocalLineAt(lines: readonly VocalLine[], time: number): VocalLine | undefined {
  const line = lines.findLast(({ start }, index) => {
    const previousEnd = lines[index - 1]?.end ?? -Infinity;
    return time >= Math.max(start - LEAD_SECONDS, previousEnd);
  });
  return line && time < line.end + LINGER_SECONDS ? line : undefined;
}

/** The syllables get the color of their singer when they are sung. */
export function drawVocals(
  context: CanvasRenderingContext2D,
  layout: ScreenLayout,
  { singers, words, notes }: VocalLine,
  time: number,
) {
  const sungColor = singers.length > 1 ? COLORS.yellow : SINGER_COLORS[singers[0]];
  const y = layout.safeTop + (layout.isPortrait ? 64 : 44);
  drawRows(context, layout, wrapWords(words, layout), y, (index) =>
    time >= notes[index].time ? sungColor : COLORS.paper,
  );
}

function drawRows(
  context: CanvasRenderingContext2D,
  layout: ScreenLayout,
  rows: readonly Word[][],
  firstRowY: number,
  syllableColor: (index: number) => string,
) {
  let syllableIndex = 0;
  rows.forEach((row, rowIndex) => {
    const text = row.map((word) => word.join('')).join(' ');
    const y = firstRowY + rowIndex * ROW_HEIGHT;
    let x = (layout.width - textWidth(text, SCALE)) >> 1;
    for (const word of row) {
      for (const syllable of word) {
        const color = syllableColor(syllableIndex);
        drawText(context, syllable, x, y, { scale: SCALE, color });
        x += syllable.length * letterWidth(SCALE);
        syllableIndex++;
      }
      x += letterWidth(SCALE);
    }
  });
}

/** Breaks the words into as few rows as possible and makes the rows about equally long. */
export function wrapWords(words: readonly Word[], { width }: ScreenLayout): Word[][] {
  const mostLetters = Math.floor((width - 12) / letterWidth(SCALE));
  let rows = fillRows(words, mostLetters);
  for (let letters = mostLetters - 1; letters > 0; letters--) {
    const narrower = fillRows(words, letters);
    if (narrower.length > rows.length) break;
    rows = narrower;
  }
  return rows;
}

function fillRows(words: readonly Word[], maxLetters: number): Word[][] {
  const rows: Word[][] = [[]];
  let rowLength = 0;
  for (const word of words) {
    const wordLength = word.join('').length;
    if (rowLength > 0 && rowLength + 1 + wordLength > maxLetters) {
      rows.push([]);
      rowLength = 0;
    }
    rows[rows.length - 1].push(word);
    rowLength += wordLength + (rowLength > 0 ? 1 : 0);
  }
  return rows;
}
