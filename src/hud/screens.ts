/** The texts of each screen: title, intro, result and pause. */
import type { GameView } from '../GameView.ts';
import type { RhythmRound } from '../rules/RhythmRound.ts';
import { INTRO_STEPS, STEPS_PER_BAR, STEPS_PER_BEAT } from '../song/structure.ts';
import { COLORS } from './colors.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { drawCenteredText, drawText, letterWidth, textWidth } from './PixelFont.ts';
import { TEXTS } from './texts.ts';

type Context = CanvasRenderingContext2D;

export const isBlinkVisible = (seconds: number) => seconds % 1 < 0.7;

export function drawTitleScreen(context: Context, layout: ScreenLayout, view: GameView) {
  const { width, height, safeTop, safeBottom, isPortrait } = layout;
  const [firstWord, secondWord] = TEXTS.title;
  const logoScale = isPortrait ? Math.min(6, Math.floor((width - 16) / 30)) : 4;
  const logoY = safeTop + (isPortrait ? height * 0.07 : 10);
  drawWavingText(context, firstWord, logoY, logoScale, ['#ff5060', COLORS.paper], view.seconds);
  const secondY = logoY + logoScale * 9;
  const secondColors = ['#60e890', COLORS.yellow];
  drawWavingText(context, secondWord, secondY, logoScale, secondColors, view.seconds + 1);

  const y = height - safeBottom - (isPortrait ? 96 : 56);
  drawCenteredText(context, TEXTS.instructions[0], y, 1, COLORS.paper);
  drawCenteredText(context, TEXTS.instructions[1], y + 13, 1, COLORS.paper);
  if (isBlinkVisible(view.seconds)) {
    drawCenteredText(context, TEXTS.tapToStart, y + 32, 2, COLORS.yellow);
  }
  if (view.highScore > 0 && isPortrait) {
    drawCenteredText(context, TEXTS.record(view.highScore), y + 62, 1, COLORS.lightBlue);
  }
}

/** Instructions first, then a countdown during the last bar. */
export function drawIntro(context: Context, layout: ScreenLayout, step: number) {
  const y = layout.height - layout.safeBottom - (layout.isPortrait ? 62 : 34);
  if (step < INTRO_STEPS - STEPS_PER_BAR) {
    drawCenteredText(context, TEXTS.introInstructions[0], y, 2, COLORS.white);
    drawCenteredText(context, TEXTS.introInstructions[1], y + 22, 2, COLORS.yellow);
    return;
  }
  const beatsLeft = Math.min(4, Math.floor((INTRO_STEPS - step) / STEPS_PER_BEAT) + 1);
  drawCenteredText(context, `${beatsLeft}`, y - 8, 4, COLORS.yellow);
}

export function drawResultScreen(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  round: Readonly<RhythmRound>,
) {
  const { height, safeTop, safeBottom, isPortrait } = layout;
  const { won, ornaments, ornamentsToWin, score } = round;
  const total = round.song.phrases.length;

  // The headline is at the top and the numbers on the snow, so that the tree stays visible.
  const winText = ornaments === total ? TEXTS.perfectWin : TEXTS.win;
  const headlineColor = won ? COLORS.yellow : COLORS.pink;
  drawCenteredText(context, won ? winText : TEXTS.loss, safeTop + 28, 2, headlineColor);

  const y = height - safeBottom - (isPortrait ? 112 : 64);
  const needed = won ? '' : TEXTS.ornamentsNeeded(ornamentsToWin);
  drawCenteredText(context, TEXTS.ornaments(ornaments, total) + needed, y, 1, COLORS.white);
  drawCenteredText(context, TEXTS.score(score), y + 12, 1, COLORS.lightBlue);
  const isRecord = score > 0 && score >= view.highScore;
  const recordText = isRecord ? TEXTS.newRecord : TEXTS.record(view.highScore);
  drawCenteredText(context, recordText, y + 24, 1, COLORS.green);

  if (view.canContinue && isBlinkVisible(view.seconds)) {
    const promptY = height - safeBottom - (isPortrait ? 60 : 26);
    const nextText = view.isLastSong ? TEXTS.afterLastSong : TEXTS.nextRound;
    drawCenteredText(context, won ? nextText : TEXTS.tryAgain, promptY, 2, COLORS.yellow);
  }
}

export function drawPauseOverlay(context: Context, layout: ScreenLayout) {
  drawDitheredVeil(context);
  const y = layout.height * 0.42;
  drawCenteredText(context, TEXTS.paused, y, 4, COLORS.paper);
  drawCenteredText(context, TEXTS.tapToContinue, y + 42, 1, COLORS.yellow);
}

function drawWavingText(
  context: Context,
  text: string,
  y: number,
  scale: number,
  colors: string[],
  seconds: number,
) {
  const left = (context.canvas.width - textWidth(text, scale)) / 2;
  [...text].forEach((letter, index) => {
    const letterY = y + Math.sin(seconds * 4 + index * 0.7) * 3;
    const color = colors[index % colors.length];
    drawText(context, letter, left + index * letterWidth(scale), letterY, { scale, color });
  });
}

/** Darkens the screen with a checkerboard, the way old consoles faked transparency. */
function drawDitheredVeil(context: Context) {
  const { width, height } = context.canvas;
  context.fillStyle = COLORS.outline;
  for (let y = 0; y < height; y++) {
    for (let x = y % 2; x < width; x += 2) context.fillRect(x, y, 1, 1);
  }
}
