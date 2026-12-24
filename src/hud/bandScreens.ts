/** The texts and meters of the band's songs. */
import type { BandView, GameView, ResultView, StrumView } from '../GameView.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawMenuButton, drawPromptBesideButton } from './MenuButton.ts';
import { PAUSE_BUTTON_SPACE, drawPauseButton } from './PauseButton.ts';
import { drawCenteredText, drawText, textWidth } from './PixelFont.ts';
import { drawCenteredStars, isBlinkVisible } from './screens.ts';
import { BAND_RESULTS, TEXTS, type ControlTexts } from './texts.ts';

type Context = CanvasRenderingContext2D;

const ACCENTS = { christmas: COLORS.yellow, metal: '#bfe6ff', summer: '#ffe890' };
const ENERGY_BAR = { width: 80, height: 7 };
const LOW_ENERGY = 0.3;
/** The name of the song is shown during the count-in. */
const TITLE_SECONDS = 3;

export function drawBandStatus(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  { round, chapter, songNumber, songCount }: BandView,
) {
  const accent = ACCENTS[chapter];
  const { width, safeTop } = layout;
  const y = safeTop + 9;
  drawText(context, `${round.score}`, 6, y, { color: COLORS.yellow });
  const hasPauseButton = view.state !== 'result';
  if (hasPauseButton) drawPauseButton(context, layout);
  const right = width - 6 - (hasPauseButton ? PAUSE_BUTTON_SPACE : 0);
  const songText = TEXTS.songOfChapter(chapter, songNumber, songCount);
  drawText(context, songText, right, y, { align: 'right', color: accent });

  // On a narrow screen the bar has to do without its name.
  const spaceForName = right - textWidth(songText) - (width + textWidth(TEXTS.energy)) / 2;
  if (spaceForName >= 6) {
    const color = round.energy < LOW_ENERGY ? COLORS.red : COLORS.paper;
    drawCenteredText(context, TEXTS.energy, y, 1, color);
  }
  const barX = Math.round((width - ENERGY_BAR.width) / 2);
  drawEnergy(context, barX, safeTop + 24, round.energy, accent, view);
  if (hasPauseButton && round.combo >= 10) {
    const multiplierText = TEXTS.multiplier(round.multiplier);
    drawText(context, multiplierText, 6, y + 14, { scale: 2, color: COLORS.orange });
    drawText(context, TEXTS.combo(round.combo), 6, y + 34, { color: COLORS.orange });
  }
}

function drawEnergy(
  context: Context,
  x: number,
  y: number,
  energy: number,
  accent: string,
  view: GameView,
) {
  const { width, height } = ENERGY_BAR;
  const isLow = energy < LOW_ENERGY;
  context.fillStyle = COLORS.outline;
  context.fillRect(x - 2, y - 2, width + 4, height + 4);
  context.fillStyle = '#3a3850';
  context.fillRect(x, y, width, height);
  const isDimmed = isLow && view.seconds % 0.5 > 0.35;
  context.fillStyle = isLow ? (isDimmed ? '#902838' : COLORS.red) : accent;
  context.fillRect(x, y, Math.round(width * energy), height);
}

export function drawSongTitle(context: Context, layout: ScreenLayout, view: BandView) {
  const { round, time, chapter } = view;
  if (time > TITLE_SECONDS) return;
  const y = layout.safeTop + (layout.isPortrait ? 64 : 44);
  drawCenteredText(context, round.song.title, y, 3, COLORS.white);
  drawCenteredText(context, round.song.composer, y + 30, 1, ACCENTS[chapter]);
}

export function drawBandResult(
  context: Context,
  layout: ScreenLayout,
  view: GameView,
  { round, chapter, songNumber, songCount }: BandView,
  { stars, highScore, isNewRecord }: ResultView,
  controls: ControlTexts,
) {
  const { height, safeTop, safeBottom, isPortrait } = layout;
  const isPerfect = round.hits === round.notes.length;
  const texts = BAND_RESULTS[chapter === 'christmas' ? 'metal' : chapter];
  const winText = isPerfect ? texts.perfectWin : texts.win;
  const headlineColor = round.won ? ACCENTS[chapter] : COLORS.pink;
  drawCenteredText(context, round.won ? winText : texts.loss, safeTop + 48, 2, headlineColor);
  if (round.won) drawCenteredStars(context, safeTop + 70, stars);

  const isLast = songNumber === songCount;
  const y = height - safeBottom - (isPortrait ? 150 : 88);
  if (round.won && isLast && chapter === 'metal')
    drawCenteredText(context, TEXTS.grandFinale, y - 26, 2, COLORS.white);
  drawCenteredText(context, TEXTS.hits(round.hits, round.notes.length), y, 1, COLORS.white);
  drawCenteredText(context, TEXTS.longestCombo(round.longestCombo), y + 12, 1, COLORS.orange);
  drawCenteredText(context, TEXTS.score(round.score), y + 24, 1, COLORS.lightBlue);
  const recordText = isNewRecord ? TEXTS.newRecord : TEXTS.record(highScore);
  drawCenteredText(context, recordText, y + 36, 1, COLORS.green);

  if (view.canContinue) drawMenuButton(context, layout, controls);
  if (view.canContinue && isBlinkVisible(view.seconds)) {
    const nextText = isLast ? TEXTS.continue : TEXTS.nextSong;
    const prompt = controls.prompt(round.won ? nextText : TEXTS.tryAgain);
    drawPromptBesideButton(context, layout, prompt, y + 58);
  }
}

const HINT_LEAD_SECONDS = 2.5;
const HINT_SECONDS = 5;

/** Tells about every new way to play just before it is needed for the first time. */
export function drawStrumHint(
  context: Context,
  layout: ScreenLayout,
  view: StrumView,
  controls: ControlTexts,
) {
  const { strums, holds } = view.round.song;
  const firstTimes = {
    down: strums[0].time,
    up: strums.find(({ direction }) => direction === 'up')?.time,
    chord: holds[0]?.start,
  };
  const y = layout.safeTop + (layout.isPortrait ? 64 : 44);
  for (const hint of ['down', 'up', 'chord'] as const) {
    const start = Math.max(TITLE_SECONDS, (firstTimes[hint] ?? Infinity) - HINT_LEAD_SECONDS);
    if (view.time < start || view.time > start + HINT_SECONDS) continue;
    const [headline, details] = controls.strumHints[hint];
    drawCenteredText(context, headline, y, 2, COLORS.white);
    drawCenteredText(context, details, y + 20, 1, ACCENTS[view.chapter]);
  }
}
