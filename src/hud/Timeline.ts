/** The two rows at the top: Santa's call and the player's response, with a head moving on each. */
import type { RhythmRound } from '../rules/RhythmRound.ts';
import type { Note, NoteResult } from '../rules/types.ts';
import { STEPS_PER_BAR, STEPS_PER_BEAT } from '../song/structure.ts';
import { bounceAt } from '../motion.ts';
import type { Sprites } from '../sprites.ts';
import { COLORS } from './colors.ts';
import type { ScreenLayout } from '../Viewport.ts';

/** The rows start a little before the bar, so that the head can approach the first note. */
const LEAD_STEPS = 2;
const MAX_WIDTH = 280;
const TOP = 23;
const ROW_HEIGHT = 21;
const ROW_GAP = 2;
const ICON_SIZE = 22;
/** The frame around the next note starts to shrink this many steps before it. */
const APPROACH_STEPS = 3;

const ROW_COLORS = { santa: '#b02840', elf: '#2c60b8', inactive: '#38304c' };
const RESULT_COLORS: Record<NoteResult, string> = {
  pending: COLORS.paper,
  good: '#80e8ff',
  perfect: COLORS.yellow,
  missed: '#5c5470',
};

/** Where the area below the timeline begins. */
export const TIMELINE_BOTTOM = TOP + 2 * ROW_HEIGHT + 4;

export class Timeline {
  private readonly context: CanvasRenderingContext2D;
  private readonly santaIcon: HTMLCanvasElement;
  private readonly elfIcon: HTMLCanvasElement;

  constructor(context: CanvasRenderingContext2D, sprites: Sprites) {
    this.context = context;
    this.santaIcon = createIcon(sprites.santa.headClosed.image);
    this.elfIcon = createIcon(sprites.elf.headClosed.image);
  }

  draw(
    layout: ScreenLayout,
    round: Readonly<RhythmRound>,
    phraseIndex: number,
    stepInPhrase: number,
  ) {
    const width = Math.min(layout.width - 12, MAX_WIDTH);
    const left = (layout.width - width) >> 1;
    const top = layout.safeTop + TOP;
    const row = { left, width };
    const responseStep = stepInPhrase - STEPS_PER_BAR;
    const isPlayersTurn = responseStep >= -LEAD_STEPS;
    const notes = round.notes.filter((note) => note.phraseIndex === phraseIndex);

    const santaRow = { ...row, top };
    this.drawRow(santaRow, isPlayersTurn ? null : ROW_COLORS.santa);
    for (const hit of round.song.phrases[phraseIndex].hits) {
      this.drawMarker(santaRow, hit, stepInPhrase >= hit ? COLORS.yellow : COLORS.paper, 3);
    }
    this.drawHead(santaRow, this.santaIcon, stepInPhrase);

    const elfRow = { ...row, top: top + ROW_HEIGHT + ROW_GAP };
    this.drawRow(elfRow, isPlayersTurn ? ROW_COLORS.elf : null);
    for (const note of notes) this.drawNote(elfRow, note, responseStep);
    this.drawHead(elfRow, this.elfIcon, responseStep);
  }

  private drawRow(row: Row, activeColor: string | null) {
    const { context } = this;
    context.fillStyle = COLORS.outline;
    context.fillRect(row.left, row.top, row.width, ROW_HEIGHT);
    context.fillStyle = activeColor ?? ROW_COLORS.inactive;
    context.fillRect(row.left + 1, row.top + 1, row.width - 2, ROW_HEIGHT - 2);

    context.fillStyle = activeColor ? '#ffffff60' : '#ffffff20';
    const start = stepX(row, 0);
    const length = Math.floor(stepX(row, STEPS_PER_BAR) - start);
    context.fillRect(Math.floor(start), row.top + 10, length, 1);
    for (let step = 0; step <= STEPS_PER_BAR; step += STEPS_PER_BEAT) {
      context.fillRect(Math.floor(stepX(row, step)), row.top + 5, 1, 11);
    }
  }

  private drawNote(row: Row, note: Note, responseStep: number) {
    const hit = note.step % STEPS_PER_BAR;
    const stepsLeft = hit - responseStep;
    if (note.result === 'pending' && stepsLeft < APPROACH_STEPS && stepsLeft > -1) {
      this.drawApproachFrame(row, hit, Math.max(0, stepsLeft));
    }
    this.drawMarker(row, hit, RESULT_COLORS[note.result], note.result === 'perfect' ? 4 : 3);
  }

  /** Shrinks onto the note: the right moment to tap is when it touches the marker. */
  private drawApproachFrame(row: Row, step: number, stepsLeft: number) {
    const radius = 4 + Math.round(stepsLeft * 2.5);
    const x = Math.round(stepX(row, step));
    const y = row.top + 10;
    this.context.strokeStyle = COLORS.yellow;
    this.context.strokeRect(x - radius + 0.5, y - radius + 0.5, radius * 2, radius * 2);
  }

  private drawMarker(row: Row, step: number, color: string, radius: number) {
    const { context } = this;
    const left = Math.round(stepX(row, step)) - radius;
    const top = row.top + 10 - radius;
    const size = radius * 2 + 1;
    // Two overlapping rectangles make an outline with rounded corners.
    context.fillStyle = COLORS.outline;
    context.fillRect(left - 1, top, size + 2, size);
    context.fillRect(left, top - 1, size, size + 2);
    context.fillStyle = color;
    context.fillRect(left, top, size, size);
  }

  private drawHead(row: Row, icon: HTMLCanvasElement, step: number) {
    if (step < -LEAD_STEPS || step > STEPS_PER_BAR + 0.5) return;
    const hop = Math.round(bounceAt(step / STEPS_PER_BEAT) * 3);
    this.context.drawImage(icon, Math.round(stepX(row, step)) - ICON_SIZE / 2, row.top - 1 - hop);
  }
}

interface Row {
  left: number;
  top: number;
  width: number;
}

function stepX(row: Row, step: number): number {
  const progress = (step + LEAD_STEPS) / (STEPS_PER_BAR + LEAD_STEPS);
  return row.left + 14 + progress * (row.width - 24);
}

function createIcon(image: HTMLImageElement): HTMLCanvasElement {
  const icon = document.createElement('canvas');
  icon.width = icon.height = ICON_SIZE;
  const width = image.width * (ICON_SIZE / image.height);
  icon.getContext('2d')!.drawImage(image, (ICON_SIZE - width) / 2, 0, width, ICON_SIZE);
  return icon;
}
