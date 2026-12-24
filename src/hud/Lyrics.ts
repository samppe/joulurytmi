/** The words of the current phrase, colored syllable by syllable. */
import type { RhythmRound } from '../rules/RhythmRound.ts';
import type { NoteResult } from '../rules/types.ts';
import { STEPS_PER_BAR } from '../song/structure.ts';
import { COLORS } from './colors.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { drawText, letterWidth, textWidth } from './PixelFont.ts';

const SCALE = 2;
const LINE_HEIGHT = 24;
const RESULT_COLORS: Record<NoteResult, string> = {
  pending: COLORS.paper,
  good: '#80e8ff',
  perfect: COLORS.yellow,
  missed: '#8c84a0',
};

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

  const lines = wrapWords(words, Math.floor((layout.width - 12) / letterWidth(SCALE)));
  const lastLineY = layout.height - layout.safeBottom - (layout.isPortrait ? 52 : 24);
  let syllableIndex = 0;
  lines.forEach((line, lineIndex) => {
    const text = line.map((word) => word.join('')).join(' ');
    const y = lastLineY - (lines.length - 1 - lineIndex) * LINE_HEIGHT;
    let x = (layout.width - textWidth(text, SCALE)) >> 1;
    for (const word of line) {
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

function wrapWords(words: readonly Word[], maxLetters: number): Word[][] {
  const lines: Word[][] = [[]];
  let lineLength = 0;
  for (const word of words) {
    const wordLength = word.join('').length;
    if (lineLength > 0 && lineLength + 1 + wordLength > maxLetters) {
      lines.push([]);
      lineLength = 0;
    }
    lines[lines.length - 1].push(word);
    lineLength += wordLength + (lineLength > 0 ? 1 : 0);
  }
  return lines;
}
