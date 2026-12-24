/**
 * What the rules of the band's songs have in common. Hits give energy and misses take it away. The
 * song is lost when the energy runs out.
 */
import type { BandSong } from '../song/BandSong.ts';
import type { Accuracy, NoteResult } from './types.ts';

export interface BandRules {
  /** Seconds from the exact time of the note. */
  readonly hitWindow: { readonly perfect: number; readonly good: number };
  readonly points: { readonly perfect: number; readonly good: number };
  /** The multiplier grows by one after this many notes in a row, up to the maximum. */
  readonly notesPerMultiplier: number;
  readonly maxMultiplier: number;
  /** Energy is between 0 and 1. */
  readonly energy: {
    readonly start: number;
    readonly perfect: number;
    readonly good: number;
    readonly missed: number;
    readonly stray: number;
  };
}

export interface TimedNote {
  readonly time: number;
  result: NoteResult;
}

export interface SongFinished {
  type: 'songFinished';
  won: boolean;
}

export abstract class BandRound<Song extends BandSong, Note extends TimedNote> {
  readonly song: Song;
  readonly notes: readonly Note[];
  score = 0;
  /** Consecutive notes hit. */
  combo = 0;
  longestCombo = 0;
  hits = 0;
  energy: number;
  won = false;
  protected isFinished = false;
  private readonly rules: BandRules;

  constructor(song: Song, notes: readonly Note[], rules: BandRules) {
    this.song = song;
    this.notes = notes;
    this.rules = rules;
    this.energy = rules.energy.start;
  }

  get multiplier(): number {
    const { notesPerMultiplier, maxMultiplier } = this.rules;
    return Math.min(1 + Math.floor(this.combo / notesPerMultiplier), maxMultiplier);
  }

  protected hit(note: Note, time: number): Accuracy {
    const { hitWindow, points, energy } = this.rules;
    const isPerfect = Math.abs(note.time - time) <= hitWindow.perfect;
    const result = isPerfect ? 'perfect' : 'good';
    note.result = result;
    this.score += points[result] * this.multiplier;
    this.changeEnergy(energy[result]);
    this.hits++;
    this.combo++;
    this.longestCombo = Math.max(this.longestCombo, this.combo);
    if (isPerfect) return 'perfect';
    return time < note.time ? 'early' : 'late';
  }

  protected miss(note: Note) {
    note.result = 'missed';
    this.combo = 0;
    this.changeEnergy(this.rules.energy.missed);
  }

  /** The player did something at a moment that has no note. */
  protected stray() {
    this.combo = 0;
    this.changeEnergy(this.rules.energy.stray);
  }

  /** The notes that can no longer be hit. */
  protected notesPassedAt(time: number): Note[] {
    const passed: Note[] = [];
    for (const note of this.notes) {
      if (note.time + this.rules.hitWindow.good >= time) break;
      if (note.result === 'pending') passed.push(note);
    }
    return passed;
  }

  protected closestPendingNote(time: number, isSuitable: (note: Note) => boolean): Note | null {
    let closest: Note | null = null;
    let closestDistance = this.rules.hitWindow.good;
    for (const note of this.notes) {
      const distance = Math.abs(note.time - time);
      if (note.result !== 'pending' || distance >= closestDistance || !isSuitable(note)) continue;
      closest = note;
      closestDistance = distance;
    }
    return closest;
  }

  /** Trying things out before the first note and after the last one is free. */
  protected isPlaying(time: number): boolean {
    return time > this.notes[0].time && time < this.notes.at(-1)!.time;
  }

  protected finishIfOver(time: number): SongFinished[] {
    if (this.energy > 0 && time <= this.song.duration) return [];
    this.isFinished = true;
    this.won = this.energy > 0;
    return [{ type: 'songFinished', won: this.won }];
  }

  private changeEnergy(change: number) {
    this.energy = Math.min(1, Math.max(0, this.energy + change));
  }
}
