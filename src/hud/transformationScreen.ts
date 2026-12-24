/** The flash, the logo and the new instructions of a transformation. */
import type { GameView } from '../GameView.ts';
import { flashAt, type Transformation } from '../story/transformation.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawCenteredText } from './PixelFont.ts';
import { isBlinkVisible } from './screens.ts';
import type { ControlTexts } from './texts.ts';

const ACCENTS: Record<Transformation['name'], string> = {
  blackMetal: '#bfe6ff',
  midsummer: COLORS.yellow,
};
const LOGO_FALL_SECONDS = 0.25;

export function drawTransformation(
  context: CanvasRenderingContext2D,
  layout: ScreenLayout,
  view: GameView,
  transformation: Transformation,
  logo: HTMLImageElement,
  controls: ControlTexts,
) {
  const { width, height, safeTop, safeBottom, isPortrait } = layout;
  const { name, logoAt, finaleAt } = transformation;
  const time = view.transformationTime!;
  const accent = ACCENTS[name];
  drawFlash(context, flashAt(transformation, time));

  if (time >= logoAt) {
    const scale = Math.min(1, (width - 8) / logo.width);
    const logoWidth = Math.round(logo.width * scale);
    const logoHeight = Math.round(logo.height * scale);
    const top = safeTop + (isPortrait ? 26 : 4);
    // Drops into its place from above.
    const fall = Math.max(0, 1 - (time - logoAt) / LOGO_FALL_SECONDS);
    const y = Math.round(top - fall * (top + logoHeight));
    context.imageSmoothingEnabled = false;
    context.drawImage(logo, Math.round((width - logoWidth) / 2), y, logoWidth, logoHeight);
  }

  if (time >= finaleAt) {
    const y = height - safeBottom - (isPortrait ? 96 : 60);
    const [headline, details] = controls.newInstructions[name];
    drawCenteredText(context, headline, y, 2, COLORS.white);
    drawCenteredText(context, details, y + 20, 1, accent);
    if (isBlinkVisible(view.seconds)) {
      drawCenteredText(context, controls.start, y + 40, 2, accent);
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
