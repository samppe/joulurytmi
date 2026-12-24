/** The flash, the logo and the last words of the transformation. */
import type { GameView } from '../GameView.ts';
import { FINALE_AT, LOGO_AT, flashAt } from '../story/transformation.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawCenteredText } from './PixelFont.ts';
import { isBlinkVisible } from './screens.ts';
import { TEXTS } from './texts.ts';

const ICE = '#bfe6ff';
const LOGO_FALL_SECONDS = 0.25;

export function drawFinale(
  context: CanvasRenderingContext2D,
  layout: ScreenLayout,
  view: GameView,
  time: number,
  logo: HTMLImageElement,
) {
  const { width, height, safeTop, safeBottom, isPortrait } = layout;
  drawFlash(context, flashAt(time));

  if (time >= LOGO_AT) {
    const scale = Math.min(1, (width - 8) / logo.width);
    const logoWidth = Math.round(logo.width * scale);
    const logoHeight = Math.round(logo.height * scale);
    const top = safeTop + (isPortrait ? 26 : 4);
    // Drops into its place from above.
    const fall = Math.max(0, 1 - (time - LOGO_AT) / LOGO_FALL_SECONDS);
    const y = Math.round(top - fall * (top + logoHeight));
    context.imageSmoothingEnabled = false;
    context.drawImage(logo, Math.round((width - logoWidth) / 2), y, logoWidth, logoHeight);
  }

  if (time >= FINALE_AT) {
    const y = height - safeBottom - (isPortrait ? 96 : 60);
    drawCenteredText(context, TEXTS.metalInstructions[0], y, 2, COLORS.white);
    drawCenteredText(context, TEXTS.metalInstructions[1], y + 20, 1, ICE);
    if (isBlinkVisible(view.seconds)) {
      drawCenteredText(context, TEXTS.tapToStart, y + 40, 2, ICE);
    }
  }
}

/** Fades by leaving out pixels in a pattern instead of using transparency. */
function drawFlash(context: CanvasRenderingContext2D, strength: number) {
  if (strength <= 0) return;
  const { width, height } = context.canvas;
  context.fillStyle = '#fff';
  if (strength > 0.75) {
    context.fillRect(0, 0, width, height);
    return;
  }
  const gap = strength > 0.45 ? 2 : 4;
  for (let y = 0; y < height; y += gap / 2) {
    const shift = ((y / (gap / 2)) % 2) * (gap / 2);
    for (let x = shift; x < width; x += gap) context.fillRect(x, y, 1, 1);
  }
}
