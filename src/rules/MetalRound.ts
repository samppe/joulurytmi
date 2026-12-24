/** The rules of the two-button songs: every note has its own button. */
import { METAL } from '../config.ts';
import type { ButtonNote, Lane, MetalSong } from '../song/MetalSong.ts';
import { BandRound, type SongFinished, type TimedNote } from './BandRound.ts';
import type { Accuracy } from './types.ts';

export type LaneNote = ButtonNote & TimedNote;

export type MetalEvent =
  | { type: 'laneHit'; lane: Lane; accuracy: Accuracy }
  | { type: 'laneMissed'; lane: Lane }
  | { type: 'strayPress'; lane: Lane }
  | SongFinished;

export class MetalRound extends BandRound<MetalSong, LaneNote> {
  constructor(song: MetalSong) {
    super(
      song,
      song.buttons.map((note) => ({ ...note, result: 'pending' })),
      METAL,
    );
  }

  /** The player pressed a button at the given song time. */
  press(lane: Lane, time: number): MetalEvent[] {
    if (this.isFinished) return [];
    const note = this.closestPendingNote(time, (candidate) => candidate.lane === lane);
    if (note) return [{ type: 'laneHit', lane, accuracy: this.hit(note, time) }];
    if (!this.isPlaying(time)) return [];
    this.stray();
    return [{ type: 'strayPress', lane }];
  }

  /** Call on every frame. Returns what has happened since the previous call. */
  update(time: number): MetalEvent[] {
    if (this.isFinished) return [];
    const missed = this.notesPassedAt(time).map((note): MetalEvent => {
      this.miss(note);
      return { type: 'laneMissed', lane: note.lane };
    });
    return [...missed, ...this.finishIfOver(time)];
  }
}
