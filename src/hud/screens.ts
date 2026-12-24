/** The texts of each screen: title, intro, result and pause. */
import type { EndingView, GameView, ResultView } from '../GameView.ts';
import type { RhythmRound } from '../rules/RhythmRound.ts';
import { INTRO_STEPS, STEPS_PER_BAR, STEPS_PER_BEAT } from '../song/structure.ts';
import { COLORS } from './colors.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { drawCenteredText, drawText, letterWidth, textWidth } from './PixelFont.ts';
import { drawMenuButton, drawPromptBesideButton } from './MenuButton.ts';
import { STAR_SIZE, drawStar, drawStars, starsWidth } from './stars.ts';
import { TEXTS, type ControlTexts } from './texts.ts';

type Context = CanvasRenderingContext2D;

export const isBlinkVisible = (seconds: number) => seconds % 1 < 0.7;

export function drawTitleScreen(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  controls: ControlTexts,
) {
  const { width, height, safeTop, safeBottom, isPortrait } = layout;
  const [firstWord, secondWord] = TEXTS.title;
  const logoScale = isPortrait ? Math.min(6, Math.floor((width - 16) / 30)) : 4;
  const logoY = safeTop + (isPortrait ? height * 0.07 : 10);
  drawWavingText(context, firstWord, logoY, logoScale, ['#ff5060', COLORS.paper], view.seconds);
  const secondY = logoY + logoScale * 9;
  const secondColors = ['#60e890', COLORS.yellow];
  drawWavingText(context, secondWord, secondY, logoScale, secondColors, view.seconds + 1);

  const y = height - safeBottom - (isPortrait ? 96 : 56);
  drawCenteredText(context, controls.instructions[0], y, 1, COLORS.paper);
  drawCenteredText(context, controls.instructions[1], y + 13, 1, COLORS.paper);
  if (isBlinkVisible(view.seconds)) {
    drawCenteredText(context, controls.start, y + 32, 2, COLORS.yellow);
  }
  const version = TEXTS.version(GAME_VERSION);
  const versionY = height - safeBottom - 14;
  if (isPortrait) drawCenteredText(context, version, versionY, 1, COLORS.lightBlue);
  else
    drawText(context, version, width - 34, versionY, { align: 'right', color: COLORS.lightBlue });
}

/** Shown if the browser did not let the sound start. */
export function drawLoadingScreen(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  controls: ControlTexts,
) {
  if (!view.canContinue || !isBlinkVisible(view.seconds)) return;
  const y = layout.height - layout.safeBottom - 64;
  drawCenteredText(context, controls.start, y, 2, COLORS.yellow);
}

/** Instructions first, then a countdown during the last bar. */
export function drawIntro(
  context: Context,
  layout: ScreenLayout,
  step: number,
  controls: ControlTexts,
) {
  const y = layout.height - layout.safeBottom - (layout.isPortrait ? 62 : 44);
  if (step < INTRO_STEPS - STEPS_PER_BAR) {
    const { introDetails } = controls;
    introDetails.forEach((text, index) => {
      const detailY = y - 6 - (introDetails.length - index) * 12;
      drawCenteredText(context, text, detailY, 1, COLORS.paper);
    });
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
  { stars, highScore, isNewRecord }: ResultView,
  controls: ControlTexts,
) {
  const { height, safeTop, safeBottom, isPortrait } = layout;
  const { won, ornaments, ornamentsToWin, score } = round;
  const total = round.song.phrases.length;

  // The headline is at the top and the numbers on the snow, so that the tree stays visible.
  const winText = ornaments === total ? TEXTS.perfectWin : TEXTS.win;
  const headlineColor = won ? COLORS.yellow : COLORS.pink;
  drawCenteredText(context, won ? winText : TEXTS.loss, safeTop + 28, 2, headlineColor);
  if (won) drawCenteredStars(context, safeTop + 50, stars);

  const y = height - safeBottom - (isPortrait ? 122 : 78);
  const needed = won ? '' : TEXTS.ornamentsNeeded(ornamentsToWin);
  drawCenteredText(context, TEXTS.ornaments(ornaments, total) + needed, y, 1, COLORS.white);
  drawCenteredText(context, TEXTS.hits(round.hits, round.notes.length), y + 12, 1, COLORS.orange);
  drawCenteredText(context, TEXTS.score(score), y + 24, 1, COLORS.lightBlue);
  const recordText = isNewRecord ? TEXTS.newRecord : TEXTS.record(highScore);
  drawCenteredText(context, recordText, y + 36, 1, COLORS.green);

  if (view.canContinue) drawMenuButton(context, layout, controls);
  if (view.canContinue && isBlinkVisible(view.seconds)) {
    const promptY = height - safeBottom - (isPortrait ? 64 : 26);
    const nextText = view.isLastOfChapter ? TEXTS.continue : TEXTS.nextRound;
    const prompt = controls.prompt(won ? nextText : TEXTS.tryAgain);
    drawPromptBesideButton(context, layout, prompt, promptY);
  }
}

export function drawCenteredStars(context: Context, y: number, stars: number) {
  const scale = 2;
  drawStars(context, (context.canvas.width - starsWidth(scale)) / 2, y, stars, scale);
}

export function drawPauseOverlay(context: Context, layout: ScreenLayout, controls: ControlTexts) {
  drawDitheredVeil(context);
  const y = layout.height * 0.42;
  drawCenteredText(context, TEXTS.paused, y, 4, COLORS.paper);
  drawCenteredText(context, controls.continue, y + 42, 1, COLORS.yellow);
  drawMenuButton(context, layout, controls);
}

/** The last picture of the show, for now. */
export function drawEndingScreen(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  { stars, maxStars }: EndingView,
  controls: ControlTexts,
) {
  const { width, height, safeTop, safeBottom, isPortrait } = layout;
  const scale = isPortrait ? 4 : 3;
  const y = safeTop + (isPortrait ? height * 0.08 : 14);
  const colors = [COLORS.yellow, '#ff9060'];
  TEXTS.moreIsComing.forEach((line, index) => {
    drawWavingText(context, line, y + index * scale * 11, scale, colors, view.seconds);
  });

  const bottom = height - safeBottom - (isPortrait ? 96 : 60);
  const text = TEXTS.totalStars(stars, maxStars);
  const left = Math.round((width - STAR_SIZE * 2 - 6 - textWidth(text, 2)) / 2);
  drawStar(context, left, bottom - 2, 2);
  drawText(context, text, left + STAR_SIZE * 2 + 6, bottom, { scale: 2, color: COLORS.yellow });
  if (view.canContinue && isBlinkVisible(view.seconds)) {
    drawCenteredText(context, controls.prompt(TEXTS.backToTitle), bottom + 34, 2, COLORS.white);
  }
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
export function drawDitheredVeil(context: Context) {
  veil ??= context.createPattern(createCheckerboard(), 'repeat')!;
  context.fillStyle = veil;
  context.fillRect(0, 0, context.canvas.width, context.canvas.height);
}

let veil: CanvasPattern | undefined;

function createCheckerboard(): HTMLCanvasElement {
  const image = document.createElement('canvas');
  image.width = image.height = 2;
  const context = image.getContext('2d')!;
  context.fillStyle = COLORS.outline;
  context.fillRect(0, 0, 1, 1);
  context.fillRect(1, 1, 1, 1);
  return image;
}
