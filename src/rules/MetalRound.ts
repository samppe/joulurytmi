/**
 * The rules of the two-button songs: every note has to be pressed with the right button when it
 * arrives. Hits give energy and misses take it away. The song is lost when the energy runs out.
 */
import { METAL } from '../config.ts';
import type { ButtonNote, Lane, MetalSong } from '../song/MetalSong.ts';
import type { Accuracy, NoteResult } from './types.ts';

export interface LaneNote extends ButtonNote {
  result: NoteResult;
}

export type MetalEvent =
  | { type: 'laneHit'; lane: Lane; accuracy: Accuracy }
  | { type: 'laneMissed'; lane: Lane }
  | { type: 'strayPress'; lane: Lane }
  | { type: 'metalFinished'; won: boolean };

export class MetalRound {
  readonly song: MetalSong;
  readonly notes: readonly LaneNote[];
  score: number;
  /** Consecutive notes hit. */
  combo = 0;
  longestCombo = 0;
  hits = 0;
  energy = METAL.energy.start;
  won = false;
  private isFinished = false;

  constructor(song: MetalSong, startingScore = 0) {
    this.song = song;
    this.score = startingScore;
    this.notes = song.buttons.map((note) => ({ ...note, result: 'pending' }));
  }

  get multiplier(): number {
    const { notesPerMultiplier, maxMultiplier } = METAL;
    return Math.min(1 + Math.floor(this.combo / notesPerMultiplier), maxMultiplier);
  }

  /** The player pressed a button at the given song time. */
  press(lane: Lane, time: number): MetalEvent[] {
    if (this.isFinished) return [];
    const note = this.closestPendingNote(lane, time);
    if (note) return [this.hit(note, time)];
    if (!this.isPlaying(time)) return [];
    this.combo = 0;
    this.changeEnergy(METAL.energy.stray);
    return [{ type: 'strayPress', lane }];
  }

  /** Call on every frame. Returns what has happened since the previous call. */
  update(time: number): MetalEvent[] {
    if (this.isFinished) return [];
    const events: MetalEvent[] = [];
    for (const note of this.notes) {
      if (note.time + METAL.hitWindow.good >= time) break;
      if (note.result !== 'pending') continue;
      note.result = 'missed';
      this.combo = 0;
      this.changeEnergy(METAL.energy.missed);
      events.push({ type: 'laneMissed', lane: note.lane });
    }
    if (this.energy <= 0 || time > this.song.duration) {
      this.isFinished = true;
      this.won = this.energy > 0;
      events.push({ type: 'metalFinished', won: this.won });
    }
    return events;
  }

  private hit(note: LaneNote, time: number): MetalEvent {
    const isPerfect = Math.abs(note.time - time) <= METAL.hitWindow.perfect;
    note.result = isPerfect ? 'perfect' : 'good';
    this.score += METAL.points[note.result] * this.multiplier;
    this.changeEnergy(METAL.energy[note.result]);
    this.hits++;
    this.combo++;
    this.longestCombo = Math.max(this.longestCombo, this.combo);
    const accuracy = isPerfect ? 'perfect' : time < note.time ? 'early' : 'late';
    return { type: 'laneHit', lane: note.lane, accuracy };
  }

  private closestPendingNote(lane: Lane, time: number): LaneNote | null {
    let closest: LaneNote | null = null;
    let closestDistance = METAL.hitWindow.good;
    for (const note of this.notes) {
      const distance = Math.abs(note.time - time);
      if (note.lane !== lane || note.result !== 'pending' || distance >= closestDistance) continue;
      closest = note;
      closestDistance = distance;
    }
    return closest;
  }

  /** Testing the buttons before the first note and after the last one is free. */
  private isPlaying(time: number): boolean {
    return time > this.notes[0].time && time < this.notes.at(-1)!.time;
  }

  private changeEnergy(change: number) {
    this.energy = Math.min(1, Math.max(0, this.energy + change));
  }
}
