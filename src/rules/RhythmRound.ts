/**
 * The rules of one round: judges taps, keeps score and decides when phrases and the round end.
 * Knows nothing about sound or graphics; it only reports what happened as events.
 */
import {
  HIT_WINDOW,
  ORNAMENTS_TO_WIN_RATIO,
  PHRASE_PASS_RATIO,
  PHRASE_WEAK_RATIO,
  POINTS,
  STRAY_TAP_PENALTY,
} from '../config.ts';
import type { Song } from '../song/Song.ts';
import {
  STEPS_PER_BAR,
  STEPS_PER_PHRASE,
  endStep,
  phraseAt,
  phraseStart,
  secondsPerStep,
} from '../song/structure.ts';
import type { GameEvent, Note, PhraseRating } from './types.ts';

/** A tap this many steps before the response begins already counts as the player's turn. */
const RESPONSE_LEAD_STEPS = 0.5;
/** A phrase is judged slightly after it ends, so that a late last tap still counts. */
const JUDGING_DELAY_STEPS = 0.5;
/** The final chord rings for a moment before the result is shown. */
const ENDING_STEPS = 6;

export class RhythmRound {
  readonly song: Song;
  readonly notes: readonly Note[];
  readonly ornamentsToWin: number;
  score = 0;
  /** Consecutive notes hit. */
  combo = 0;
  ornaments = 0;
  won = false;

  private readonly secondsPerStep: number;
  private strayTaps = 0;
  private judgedPhrases = 0;
  private lastSungSyllable = '';
  private finished = false;

  constructor(song: Song, tempo: number) {
    this.song = song;
    this.ornamentsToWin = Math.ceil(song.phrases.length * ORNAMENTS_TO_WIN_RATIO);
    this.secondsPerStep = secondsPerStep(tempo);
    this.notes = createNotes(song, this.secondsPerStep);
  }

  get hits(): number {
    return this.notes.filter(isHit).length;
  }

  /** The player tapped at the given song time. */
  tap(time: number): GameEvent[] {
    const note = this.closestPendingNote(time);
    if (note) return [this.hit(note, time)];
    if (this.isPlayersTurn(time)) return [this.strayTap()];
    return [];
  }

  /** Call on every frame. Returns what has happened since the previous call. */
  update(time: number): GameEvent[] {
    const step = time / this.secondsPerStep;
    const events: GameEvent[] = [];
    if (this.santaStartedNewSyllable(step)) events.push({ type: 'santaSang' });
    this.markMissedNotes(time);
    while (this.isNextPhraseOver(step)) events.push(...this.judgeNextPhrase());
    if (!this.finished && step > endStep(this.song) + ENDING_STEPS) {
      this.finished = true;
      this.won = this.ornaments >= this.ornamentsToWin;
      events.push({ type: 'roundFinished', won: this.won });
    }
    return events;
  }

  private closestPendingNote(time: number): Note | null {
    let closest: Note | null = null;
    let closestDistance = HIT_WINDOW.good;
    for (const note of this.notes) {
      const distance = Math.abs(note.time - time);
      if (note.result !== 'pending' || distance > closestDistance) continue;
      if (closest && distance === closestDistance) continue;
      closest = note;
      closestDistance = distance;
    }
    return closest;
  }

  private hit(note: Note, time: number): GameEvent {
    const isPerfect = Math.abs(note.time - time) <= HIT_WINDOW.perfect;
    note.result = isPerfect ? 'perfect' : 'good';
    this.combo++;
    this.score += isPerfect ? POINTS.perfectNote : POINTS.goodNote;
    const accuracy = isPerfect ? 'perfect' : time < note.time ? 'early' : 'late';
    return { type: 'noteHit', note, accuracy };
  }

  private strayTap(): GameEvent {
    this.strayTaps++;
    this.combo = 0;
    return { type: 'strayTap' };
  }

  private isPlayersTurn(time: number): boolean {
    const position = phraseAt(this.song, time / this.secondsPerStep);
    return position !== null && position.stepInPhrase >= STEPS_PER_BAR - RESPONSE_LEAD_STEPS;
  }

  private santaStartedNewSyllable(step: number): boolean {
    const position = phraseAt(this.song, step);
    if (!position || position.stepInPhrase >= STEPS_PER_BAR) return false;
    const { hits } = this.song.phrases[position.phraseIndex];
    const syllableIndex = hits.filter((hit) => hit <= position.stepInPhrase).length - 1;
    const syllable = `${position.phraseIndex}/${syllableIndex}`;
    if (syllableIndex < 0 || syllable === this.lastSungSyllable) return false;
    this.lastSungSyllable = syllable;
    return true;
  }

  private markMissedNotes(time: number) {
    for (const note of this.notes) {
      if (note.result === 'pending' && time > note.time + HIT_WINDOW.good) {
        note.result = 'missed';
        this.combo = 0;
      }
    }
  }

  private isNextPhraseOver(step: number): boolean {
    const phraseEnd = phraseStart(this.judgedPhrases) + STEPS_PER_PHRASE;
    return this.judgedPhrases < this.song.phrases.length && step >= phraseEnd + JUDGING_DELAY_STEPS;
  }

  private judgeNextPhrase(): GameEvent[] {
    const rating = this.ratePhrase(this.judgedPhrases);
    this.judgedPhrases++;
    this.strayTaps = 0;

    const events: GameEvent[] = [];
    if (rating === 'flawless' || rating === 'passed') {
      const golden = rating === 'flawless';
      events.push({ type: 'ornamentEarned', ornamentIndex: this.ornaments, golden });
      this.ornaments++;
      this.score += golden ? POINTS.flawlessPhrase : POINTS.passedPhrase;
    }
    events.push({ type: 'phraseFinished', rating });
    return events;
  }

  private ratePhrase(phraseIndex: number): PhraseRating {
    const notes = this.notes.filter((note) => note.phraseIndex === phraseIndex);
    const hits = notes.filter(isHit).length;
    if (hits === notes.length && this.strayTaps === 0) return 'flawless';
    const ratio = (hits - this.strayTaps * STRAY_TAP_PENALTY) / notes.length;
    if (ratio >= PHRASE_PASS_RATIO) return 'passed';
    return ratio > PHRASE_WEAK_RATIO ? 'weak' : 'failed';
  }
}

const isHit = ({ result }: Note) => result === 'good' || result === 'perfect';

/** The player repeats every phrase one bar after Santa. */
function createNotes(song: Song, stepSeconds: number): Note[] {
  return song.phrases.flatMap((phrase, phraseIndex) =>
    phrase.hits.map((hit, syllableIndex) => {
      const step = phraseStart(phraseIndex) + STEPS_PER_BAR + hit;
      return { phraseIndex, syllableIndex, step, time: step * stepSeconds, result: 'pending' };
    }),
  );
}
