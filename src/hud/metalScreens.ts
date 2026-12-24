/** The texts and meters of the two-button songs. */
import type { GameView, MetalView, ResultView } from '../GameView.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawMenuButton } from './MenuButton.ts';
import { PAUSE_BUTTON_SPACE, drawPauseButton } from './PauseButton.ts';
import { drawCenteredText, drawText } from './PixelFont.ts';
import { drawCenteredStars, isBlinkVisible } from './screens.ts';
import { TEXTS } from './texts.ts';

type Context = CanvasRenderingContext2D;

const ICE = '#bfe6ff';
const ENERGY_BAR = { width: 80, height: 7 };
const LOW_ENERGY = 0.3;
/** The name of the song is shown during the count-in. */
const TITLE_SECONDS = 3;

export function drawMetalStatus(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  { round, songNumber, songCount }: MetalView,
) {
  const { width, safeTop } = layout;
  const y = safeTop + 9;
  drawText(context, `${round.score}`, 6, y, { color: COLORS.yellow });
  const hasPauseButton = view.state !== 'result';
  if (hasPauseButton) drawPauseButton(context, layout);
  const right = width - 6 - (hasPauseButton ? PAUSE_BUTTON_SPACE : 0);
  const songText = TEXTS.metalSong(songNumber, songCount);
  drawText(context, songText, right, y, { align: 'right', color: ICE });

  drawEnergy(context, Math.round((width - ENERGY_BAR.width) / 2), safeTop + 24, round.energy, view);
  if (hasPauseButton && round.combo >= 10) {
    const multiplierText = TEXTS.multiplier(round.multiplier);
    drawText(context, multiplierText, 6, y + 14, { scale: 2, color: COLORS.orange });
    drawText(context, TEXTS.combo(round.combo), 6, y + 34, { color: COLORS.orange });
  }
}

function drawEnergy(context: Context, x: number, y: number, energy: number, view: GameView) {
  const { width, height } = ENERGY_BAR;
  const isLow = energy < LOW_ENERGY;
  drawCenteredText(context, TEXTS.energy, y - 15, 1, isLow ? COLORS.red : COLORS.paper);
  context.fillStyle = COLORS.outline;
  context.fillRect(x - 2, y - 2, width + 4, height + 4);
  context.fillStyle = '#3a3850';
  context.fillRect(x, y, width, height);
  const isDimmed = isLow && view.seconds % 0.5 > 0.35;
  context.fillStyle = isLow ? (isDimmed ? '#902838' : COLORS.red) : ICE;
  context.fillRect(x, y, Math.round(width * energy), height);
}

export function drawSongTitle(context: Context, layout: ScreenLayout, { round, time }: MetalView) {
  if (time > TITLE_SECONDS) return;
  const y = layout.safeTop + (layout.isPortrait ? 64 : 44);
  drawCenteredText(context, round.song.title, y, 3, COLORS.white);
  drawCenteredText(context, round.song.composer, y + 30, 1, ICE);
}

export function drawMetalResult(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  { round, songNumber, songCount }: MetalView,
  { stars, highScore, isNewRecord }: ResultView,
) {
  const { height, safeTop, safeBottom, isPortrait } = layout;
  const isPerfect = round.hits === round.notes.length;
  const winText = isPerfect ? TEXTS.metalPerfectWin : TEXTS.metalWin;
  const headlineColor = round.won ? ICE : COLORS.pink;
  drawCenteredText(context, round.won ? winText : TEXTS.metalLoss, safeTop + 48, 2, headlineColor);
  if (round.won) drawCenteredStars(context, safeTop + 70, stars);

  const isLast = songNumber === songCount;
  const y = height - safeBottom - (isPortrait ? 150 : 88);
  if (round.won && isLast) drawCenteredText(context, TEXTS.grandFinale, y - 26, 2, COLORS.white);
  drawCenteredText(context, TEXTS.hits(round.hits, round.notes.length), y, 1, COLORS.white);
  drawCenteredText(context, TEXTS.longestCombo(round.longestCombo), y + 12, 1, COLORS.orange);
  drawCenteredText(context, TEXTS.score(round.score), y + 24, 1, COLORS.lightBlue);
  const recordText = isNewRecord ? TEXTS.newRecord : TEXTS.record(highScore);
  drawCenteredText(context, recordText, y + 36, 1, COLORS.green);

  if (view.canContinue) drawMenuButton(context, layout);
  if (view.canContinue && isBlinkVisible(view.seconds)) {
    const nextText = isLast ? TEXTS.backToTitle : TEXTS.nextMetalSong;
    drawCenteredText(context, round.won ? nextText : TEXTS.tryAgain, y + 58, 2, COLORS.yellow);
  }
}
