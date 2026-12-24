/** The list of songs. Songs that have not been reached yet are shown as question marks. */
import type { MenuSong, MenuView } from '../GameView.ts';
import type { Point, ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawCenteredText, drawText } from './PixelFont.ts';
import { drawDitheredVeil } from './screens.ts';
import { drawStars } from './stars.ts';
import { TEXTS } from './texts.ts';

type Context = CanvasRenderingContext2D;

const HEADER_HEIGHT = 32;
const BOTTOM_MARGIN = 6;
const MAX_ROW = { width: 232, height: 40 };
const GAP = 3;
const ICON_SIZE = 20;
const ICE = '#bfe6ff';
const ROW_COLORS = { christmas: '#2a2054', metal: '#16141f', locked: '#1c1830' };
const LOCKED_INK = '#7c7898';

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** One column in portrait, two in landscape. */
function boxOf(index: number, count: number, layout: ScreenLayout): Box {
  const { width, height, safeTop, safeBottom, isPortrait } = layout;
  const columns = isPortrait ? 1 : 2;
  const rows = Math.ceil(count / columns);
  const freeHeight = height - safeTop - safeBottom - HEADER_HEIGHT - BOTTOM_MARGIN;
  const rowHeight = Math.min(MAX_ROW.height, Math.floor(freeHeight / rows));
  const columnWidth = Math.min(MAX_ROW.width, Math.floor((width - 8) / columns));
  const left = Math.round((width - columnWidth * columns) / 2);
  return {
    left: left + Math.floor(index / rows) * columnWidth + 1,
    top: safeTop + HEADER_HEIGHT + (index % rows) * rowHeight,
    width: columnWidth - 2,
    height: rowHeight - GAP,
  };
}

/** Returns the index of the song at the given point, or null. */
export function songAt({ x, y }: Point, count: number, layout: ScreenLayout): number | null {
  for (let index = 0; index < count; index++) {
    const { left, top, width, height } = boxOf(index, count, layout);
    if (x >= left && x < left + width && y >= top && y < top + height + GAP) return index;
  }
  return null;
}

export function drawSongMenu(context: Context, layout: ScreenLayout, menu: MenuView) {
  drawDitheredVeil(context);
  drawCenteredText(context, TEXTS.chooseSong, layout.safeTop + 10, 2, COLORS.yellow);
  menu.songs.forEach((song, index) => {
    const box = boxOf(index, menu.songs.length, layout);
    drawSong(context, box, song, index + 1, index === menu.selectedIndex);
  });
}

function drawSong(context: Context, box: Box, song: MenuSong, number: number, isSelected: boolean) {
  const { left, top, width, height } = box;
  const { isUnlocked, isMetal, title, record } = song;
  const unlockedInk = isMetal ? ICE : COLORS.yellow;
  const ink = isUnlocked ? unlockedInk : LOCKED_INK;

  context.fillStyle = isSelected ? COLORS.yellow : COLORS.outline;
  context.fillRect(left, top, width, height);
  context.fillStyle = isUnlocked ? ROW_COLORS[isMetal ? 'metal' : 'christmas'] : ROW_COLORS.locked;
  context.fillRect(left + 1, top + 1, width - 2, height - 2);

  const iconTop = top + Math.floor((height - ICON_SIZE) / 2);
  context.fillStyle = ink;
  context.fillRect(left + 5, iconTop, ICON_SIZE, ICON_SIZE);
  context.fillStyle = COLORS.outline;
  context.fillRect(left + 6, iconTop + 1, ICON_SIZE - 2, ICON_SIZE - 2);
  const icon = isUnlocked ? `${number}` : '?';
  drawText(context, icon, left + 5 + ICON_SIZE / 2, iconTop + 7, { align: 'center', color: ink });

  const textLeft = left + ICON_SIZE + 12;
  if (!isUnlocked) {
    drawText(context, TEXTS.lockedSong, textLeft, iconTop + 7, { color: ink });
    return;
  }
  const middle = top + Math.floor(height / 2);
  drawText(context, title, textLeft, middle - 9, { color: COLORS.white });
  drawStars(context, textLeft, middle + 3, record.stars);
  if (record.score > 0) {
    const style = { align: 'right', color: COLORS.lightBlue } as const;
    drawText(context, `${record.score}`, left + width - 6, middle + 4, style);
  }
}
