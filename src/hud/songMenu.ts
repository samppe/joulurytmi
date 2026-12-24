/** The list of songs, one page for each chapter of the show. Songs that have not been reached yet are shown as question marks. */
import type { MenuSong, MenuView } from '../GameView.ts';
import type { Chapter } from '../songs/catalog.ts';
import type { Point, ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import { drawCenteredText, drawText } from './PixelFont.ts';
import { drawDitheredVeil } from './screens.ts';
import { drawStars } from './stars.ts';
import { CHAPTER_NAMES, TEXTS, type ControlTexts } from './texts.ts';

type Context = CanvasRenderingContext2D;

const TABS = { top: 31, height: 18 };
const HEADER_HEIGHT = 56;
const BOTTOM_MARGIN = 6;
const MAX_ROW = { width: 232, height: 40 };
const GAP = 3;
/** The switch of the vocals is below the metal songs. */
const SWITCH_HEIGHT = 20;
const ICON_SIZE = 20;
const CHAPTER_COLORS: Record<Chapter, { row: string; ink: string }> = {
  christmas: { row: '#2a2054', ink: COLORS.yellow },
  metal: { row: '#16141f', ink: '#bfe6ff' },
  summer: { row: '#1c4438', ink: '#ffe890' },
};
const LOCKED_ROW = '#1c1830';
const LOCKED_INK = '#7c7898';

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type MenuItem =
  | { type: 'song'; index: number }
  | { type: 'chapter'; firstIndex: number }
  | { type: 'vocals' }
  | null;

interface Page {
  readonly chapter: Chapter;
  readonly songs: readonly MenuSong[];
  /** Position of the page's first song in the whole list. */
  readonly firstIndex: number;
}

function pagesOf({ songs }: MenuView): Page[] {
  const chapters = [...new Set(songs.map(({ chapter }) => chapter))];
  return chapters.map((chapter) => ({
    chapter,
    songs: songs.filter((song) => song.chapter === chapter),
    firstIndex: songs.findIndex((song) => song.chapter === chapter),
  }));
}

const openPage = (pages: Page[], { selectedIndex }: MenuView): Page =>
  pages.findLast(({ firstIndex }) => firstIndex <= selectedIndex)!;

export const hasVocalsSwitch = (menu: MenuView): boolean =>
  openPage(pagesOf(menu), menu).chapter === 'metal';

function boxOfSong(position: number, { chapter, songs }: Page, layout: ScreenLayout): Box {
  const { width, height, safeTop, safeBottom } = layout;
  const footerHeight = BOTTOM_MARGIN + (chapter === 'metal' ? SWITCH_HEIGHT + GAP : 0);
  const freeHeight = height - safeTop - safeBottom - HEADER_HEIGHT - footerHeight;
  const rowHeight = Math.min(MAX_ROW.height, Math.floor(freeHeight / songs.length));
  const rowWidth = Math.min(MAX_ROW.width, width - 8);
  return {
    left: Math.round((width - rowWidth) / 2),
    top: safeTop + HEADER_HEIGHT + position * rowHeight,
    width: rowWidth,
    height: rowHeight - GAP,
  };
}

/** The place right after the last song. */
const boxOfSwitch = (page: Page, layout: ScreenLayout): Box => ({
  ...boxOfSong(page.songs.length, page, layout),
  height: SWITCH_HEIGHT,
});

function boxOfTab(position: number, count: number, { width, safeTop }: ScreenLayout): Box {
  const rowWidth = Math.min(MAX_ROW.width, width - 8);
  const tabWidth = Math.floor((rowWidth + GAP) / count);
  const left = Math.round((width - rowWidth) / 2) + position * tabWidth;
  return { left, top: safeTop + TABS.top, width: tabWidth - GAP, height: TABS.height };
}

const isInside = ({ x, y }: Point, { left, top, width, height }: Box) =>
  x >= left && x < left + width + GAP && y >= top && y < top + height + GAP;

/** Returns what is at the given point. */
export function menuItemAt(point: Point, menu: MenuView, layout: ScreenLayout): MenuItem {
  const pages = pagesOf(menu);
  const tab = pages.findIndex((_, i) => isInside(point, boxOfTab(i, pages.length, layout)));
  if (tab >= 0) return { type: 'chapter', firstIndex: pages[tab].firstIndex };
  const page = openPage(pages, menu);
  const { songs, firstIndex } = page;
  if (hasVocalsSwitch(menu) && isInside(point, boxOfSwitch(page, layout))) {
    return { type: 'vocals' };
  }
  const row = songs.findIndex((_, i) => isInside(point, boxOfSong(i, page, layout)));
  return row >= 0 ? { type: 'song', index: firstIndex + row } : null;
}

export function drawSongMenu(
  context: Context,
  layout: ScreenLayout,
  menu: MenuView,
  controls: ControlTexts,
) {
  drawDitheredVeil(context);
  drawCenteredText(context, controls.chooseSong, layout.safeTop + 10, 2, COLORS.yellow);
  const pages = pagesOf(menu);
  const page = openPage(pages, menu);
  pages.forEach((tab, index) => {
    drawTab(context, boxOfTab(index, pages.length, layout), tab, tab === page);
  });
  page.songs.forEach((song, index) => {
    const box = boxOfSong(index, page, layout);
    drawSong(context, box, song, page.firstIndex + index === menu.selectedIndex);
  });
  if (hasVocalsSwitch(menu)) {
    drawSwitch(context, boxOfSwitch(page, layout), controls.metalVocals, menu.hasMetalVocals);
  }
}

function drawSwitch(context: Context, box: Box, name: string, isOn: boolean) {
  const { left, top, width, height } = box;
  context.fillStyle = isOn ? COLORS.green : LOCKED_INK;
  context.fillRect(left, top, width, height);
  context.fillStyle = COLORS.outline;
  context.fillRect(left + 1, top + 1, width - 2, height - 2);
  drawText(context, name, left + 6, top + 7);
  const color = isOn ? COLORS.green : LOCKED_INK;
  const style = { align: 'right', color } as const;
  drawText(context, isOn ? TEXTS.on : TEXTS.off, left + width - 6, top + 7, style);
}

function drawTab(context: Context, box: Box, { chapter, songs }: Page, isOpen: boolean) {
  const { left, top, width, height } = box;
  const { isUnlocked } = songs[0];
  const { row, ink } = CHAPTER_COLORS[chapter];
  context.fillStyle = isOpen ? ink : COLORS.outline;
  context.fillRect(left, top, width, height);
  context.fillStyle = isUnlocked ? row : LOCKED_ROW;
  context.fillRect(left + 1, top + 1, width - 2, height - 2);
  const text = isUnlocked ? CHAPTER_NAMES[chapter] : TEXTS.lockedSong;
  const color = isUnlocked ? ink : LOCKED_INK;
  drawText(context, text, left + width / 2, top + 6, { align: 'center', color });
}

function drawSong(context: Context, box: Box, song: MenuSong, isSelected: boolean) {
  const { left, top, width, height } = box;
  const { isUnlocked, chapter, number, title, record } = song;
  const { row, ink: unlockedInk } = CHAPTER_COLORS[chapter];
  const ink = isUnlocked ? unlockedInk : LOCKED_INK;

  context.fillStyle = isSelected ? COLORS.yellow : COLORS.outline;
  context.fillRect(left, top, width, height);
  context.fillStyle = isUnlocked ? row : LOCKED_ROW;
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
