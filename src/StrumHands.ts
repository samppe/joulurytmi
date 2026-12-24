/**
 * Turns the movements of two thumbs into strums and chords. The left one holds a chord button and
 * the right one swipes up and down, without having to be lifted or aimed at anything.
 */
import type { ChordButton, Direction } from './song/StrumSong.ts';
import { strumAreaAt } from './strumAreas.ts';
import type { Point, ScreenLayout } from './Viewport.ts';

/** How far a thumb has to move in one direction, in low-resolution pixels. */
const STRUM_DISTANCE = 16;
interface StrummingThumb {
  /** The highest and the lowest place since the previous strum. */
  top: number;
  bottom: number;
  direction: Direction | null;
}

export class StrumHands {
  private readonly strummingThumbs = new Map<number, StrummingThumb>();
  private readonly chordThumbs = new Map<number, ChordButton>();

  /** The thumb that was put down last decides. */
  get chord(): ChordButton | null {
    return [...this.chordThumbs.values()].at(-1) ?? null;
  }

  touch(id: number, point: Point, layout: ScreenLayout) {
    const area = strumAreaAt(point, layout);
    if (area === 'strings')
      this.strummingThumbs.set(id, { top: point.y, bottom: point.y, direction: null });
    else this.chordThumbs.set(id, area);
  }

  /** Returns the direction when a strum has just happened. */
  move(id: number, point: Point, layout: ScreenLayout): Direction | null {
    if (this.chordThumbs.has(id)) {
      // A chord thumb that slides off the buttons keeps holding the same chord.
      const area = strumAreaAt(point, layout);
      if (area !== 'strings') this.chordThumbs.set(id, area);
    }
    const { y } = point;
    const thumb = this.strummingThumbs.get(id);
    if (!thumb) return null;
    thumb.top = Math.min(thumb.top, y);
    thumb.bottom = Math.max(thumb.bottom, y);
    const isDown = thumb.direction !== 'down' && y - thumb.top >= STRUM_DISTANCE;
    const isUp = thumb.direction !== 'up' && thumb.bottom - y >= STRUM_DISTANCE;
    if (!isDown && !isUp) return null;
    thumb.direction = isDown ? 'down' : 'up';
    thumb.top = thumb.bottom = y;
    return thumb.direction;
  }

  lift(id: number) {
    this.strummingThumbs.delete(id);
    this.chordThumbs.delete(id);
  }

  reset() {
    this.strummingThumbs.clear();
    this.chordThumbs.clear();
  }

  /** The keyboard holds chords too. */
  setChordKey(chord: ChordButton, isDown: boolean) {
    const id = chord === 'first' ? -1 : -2;
    this.chordThumbs.delete(id);
    if (isDown) this.chordThumbs.set(id, chord);
  }
}
