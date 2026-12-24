/**
 * The rules of the strummed songs: swipe in the direction of the arrow, and hold the right chord if
 * the note has one.
 */
import { STRUM } from '../config.ts';
import type { ChordButton, Direction, StrumNote, StrumSong } from '../song/StrumSong.ts';
import { BandRound, type SongFinished, type TimedNote } from './BandRound.ts';
import type { Accuracy } from './types.ts';

export type PlayedStrum = StrumNote & TimedNote;

export type StrumEvent =
  | { type: 'strumHit'; direction: Direction; accuracy: Accuracy }
  /** The chord was wrong if the strum itself was right. */
  | { type: 'strumMissed'; wasChordWrong: boolean }
  | { type: 'strayStrum' }
  | SongFinished;

const opposite = (direction: Direction): Direction => (direction === 'down' ? 'up' : 'down');

export class StrumRound extends BandRound<StrumSong, PlayedStrum> {
  heldChord: ChordButton | null = null;
  private previousChord: ChordButton | null = null;
  private chordChangedAt = -Infinity;
  /** A strum that came slightly before its chord. */
  private waiting: { note: PlayedStrum; time: number } | null = null;
  /** The hand has to come back after every strum, and that is not a mistake. */
  private freeDirection: Direction | null = null;

  constructor(song: StrumSong) {
    super(
      song,
      song.strums.map((note) => ({ ...note, result: 'pending' })),
      STRUM,
    );
  }

  /** @param chord null when the hand was lifted */
  hold(chord: ChordButton | null, time: number): StrumEvent[] {
    if (chord === this.heldChord) return [];
    this.previousChord = this.heldChord;
    this.heldChord = chord;
    this.chordChangedAt = time;
    if (!this.waiting || this.isFinished || this.waiting.note.chord !== chord) return [];
    const { note, time: strummedAt } = this.waiting;
    this.waiting = null;
    return [this.play(note, strummedAt)];
  }

  strum(direction: Direction, time: number): StrumEvent[] {
    if (this.isFinished) return [];
    const isFree = direction === this.freeDirection;
    const note = this.closestPendingNote(
      time,
      (candidate) => candidate.direction === direction && candidate !== this.waiting?.note,
    );
    if (note) {
      this.freeDirection = opposite(direction);
      if (this.isChordRight(note, time)) return [this.play(note, time)];
      const events = this.giveUpWaiting();
      this.waiting = { note, time };
      return events;
    }
    this.freeDirection = isFree ? null : opposite(direction);
    if (isFree || !this.isPlaying(time)) return [];
    this.stray();
    return [{ type: 'strayStrum' }];
  }

  /** Call on every frame. Returns what has happened since the previous call. */
  update(time: number): StrumEvent[] {
    if (this.isFinished) return [];
    const events: StrumEvent[] = [];
    if (this.waiting && time > this.waiting.time + STRUM.chordTolerance) {
      events.push(...this.giveUpWaiting());
    }
    for (const note of this.notesPassedAt(time)) {
      if (note === this.waiting?.note) continue;
      this.miss(note);
      events.push({ type: 'strumMissed', wasChordWrong: false });
    }
    return [...events, ...this.finishIfOver(time)];
  }

  private play(note: PlayedStrum, time: number): StrumEvent {
    return { type: 'strumHit', direction: note.direction, accuracy: this.hit(note, time) };
  }

  private giveUpWaiting(): StrumEvent[] {
    if (!this.waiting) return [];
    this.miss(this.waiting.note);
    this.waiting = null;
    return [{ type: 'strumMissed', wasChordWrong: true }];
  }

  private isChordRight({ chord }: PlayedStrum, time: number): boolean {
    if (!chord || chord === this.heldChord) return true;
    const wasJustReleased = time - this.chordChangedAt <= STRUM.chordTolerance;
    return wasJustReleased && chord === this.previousChord;
  }
}
