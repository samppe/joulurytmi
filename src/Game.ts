/**
 * The conductor: moves between the game's states and passes events from the rules to the sound,
 * the stage and the HUD.
 *
 *   title ──> loading ──> playing ──> result ──> loading ...
 *                         │     ▲
 *                         ▼     │
 *                         paused
 */
import { GameAudio } from './audio/GameAudio.ts';
import type { GameState, GameView } from './GameView.ts';
import type { HighScore } from './highScore.ts';
import type { Hud } from './hud/Hud.ts';
import { isOnPauseButton } from './hud/PauseButton.ts';
import { RhythmRound } from './rules/RhythmRound.ts';
import type { GameEvent } from './rules/types.ts';
import type { Song } from './song/Song.ts';
import {
  INTRO_STEPS,
  STEPS_PER_BAR,
  STEPS_PER_BEAT,
  endStep,
  phraseAt,
  secondsPerStep,
} from './song/structure.ts';
import { songForRound, songs, tempoForRound } from './songs/index.ts';
import type { Singer, Stage } from './stage/Stage.ts';
import type { Point, Viewport } from './Viewport.ts';

/** Everybody dances at this speed when no song is playing. */
const IDLE_BEATS_PER_SECOND = 1.6;
const RESULT_LOCK_SECONDS = 1.3;
/** The singer changes slightly before the bar does, which prepares the player. */
const SINGER_LEAD_STEPS = { santa: 4, elf: 2 };
const LONGEST_FRAME_SECONDS = 0.1;

export class Game {
  private readonly stage: Stage;
  private readonly hud: Hud;
  private readonly viewport: Viewport;
  private readonly highScore: HighScore;
  private readonly playlist: readonly Song[];
  /** Null before the first tap and during a pause. */
  private audio: GameAudio | null = null;
  private state: GameState = 'title';
  private roundNumber = 1;
  private round: RhythmRound | null = null;
  private tempo = 0;
  /** Seconds from the start of the song. Stays still during a pause. */
  private songTime = 0;
  private step = 0;
  private resultShownAt = 0;
  private lastFrameAt = performance.now();

  constructor(stage: Stage, hud: Hud, viewport: Viewport, highScore: HighScore, playlist = songs) {
    this.stage = stage;
    this.hud = hud;
    this.viewport = viewport;
    this.highScore = highScore;
    this.playlist = playlist;
  }

  get view(): GameView {
    const seconds = performance.now() / 1000;
    return {
      state: this.state,
      seconds,
      roundNumber: this.roundNumber,
      round: this.round,
      step: this.step,
      highScore: this.highScore.value,
      canContinue: seconds - this.resultShownAt > RESULT_LOCK_SECONDS,
    };
  }

  /** @param position where the page was touched, if it was */
  tap(timestamp: number, position?: Point) {
    if (this.state !== 'playing' || this.isPauseButtonAt(position)) return;
    this.handleEvents(this.round!.tap(this.audio!.songTimeAt(timestamp)));
  }

  confirm(position?: Point) {
    // Loading can be retried, in case the system refused to start the sound.
    if (this.state === 'title' || this.state === 'loading') {
      void this.startRound();
    } else if (this.state === 'paused') {
      void this.resume();
    } else if (this.state === 'playing' && this.isPauseButtonAt(position)) {
      this.pause();
    } else if (this.state === 'result' && this.view.canContinue) {
      this.roundNumber = this.round!.won ? this.roundNumber + 1 : 1;
      void this.startRound();
    }
  }

  togglePause() {
    if (this.state === 'paused') void this.resume();
    else this.pause();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.audio!.close();
    this.audio = null;
  }

  /** Call on every animation frame. */
  frame() {
    const now = performance.now();
    const seconds = now / 1000;
    const deltaSeconds = Math.min((now - this.lastFrameAt) / 1000, LONGEST_FRAME_SECONDS);
    this.lastFrameAt = now;

    if (this.state === 'playing') this.advanceSong(now);
    if (this.state !== 'paused') {
      const isPlaying = this.state === 'playing';
      const beat = isPlaying ? this.step / STEPS_PER_BEAT : seconds * IDLE_BEATS_PER_SECOND;
      const singer = isPlaying ? this.currentSinger() : null;
      this.stage.render({ seconds, deltaSeconds, beat, singer });
    }
    this.hud.draw(this.viewport.layout, this.view);
  }

  /** Call regularly, also between frames, so that the music never runs dry. */
  scheduleSound() {
    this.audio?.scheduleUpcomingSteps();
  }

  private isPauseButtonAt(position?: Point): boolean {
    if (!position) return false;
    return isOnPauseButton(this.viewport.toPixels(position), this.viewport.layout);
  }

  private async startRound() {
    this.state = 'loading';
    if (!(await this.openAudio())) return;

    const song = songForRound(this.roundNumber, this.playlist);
    const tempo = tempoForRound(song, this.roundNumber);
    const startingScore = this.roundNumber === 1 ? 0 : this.round!.score;
    this.round = new RhythmRound(song, tempo, startingScore);
    this.tempo = tempo;
    this.songTime = 0;
    this.step = 0;
    this.audio!.startSong(song, tempo);
    this.stage.startRound();
    this.hud.clearFeedback();
    this.state = 'playing';
    if (document.hidden) this.pause();
  }

  private async resume() {
    if (!(await this.openAudio())) return;
    this.audio!.startSong(this.round!.song, this.tempo, this.songTime);
    this.state = 'playing';
    if (document.hidden) this.pause();
  }

  /**
   * Replaces the audio connection with a new one, see GameAudio.
   * Returns false if another tap has replaced it again before it was ready.
   */
  private async openAudio(): Promise<boolean> {
    this.audio?.close();
    const audio = new GameAudio(() => this.pause());
    this.audio = audio;
    await audio.open();
    return this.audio === audio;
  }

  private advanceSong(now: number) {
    if (this.audio!.isStuck()) {
      this.pause();
      return;
    }
    this.scheduleSound();
    this.songTime = this.audio!.songTimeAt(now);
    this.step = this.songTime / secondsPerStep(this.tempo);
    this.handleEvents(this.round!.update(this.songTime));
  }

  private handleEvents(events: GameEvent[]) {
    for (const event of events) this.handleEvent(event);
    this.highScore.record(this.round!.score);
  }

  private handleEvent(event: GameEvent) {
    const seconds = performance.now() / 1000;
    this.hud.showFeedback(event, seconds);
    switch (event.type) {
      case 'santaSang':
        this.stage.sing('santa', seconds);
        break;
      case 'noteHit':
        this.audio!.singAsElf(this.round!.song, event.note);
        this.stage.sing('elf', seconds);
        this.stage.celebrateHit(event.accuracy === 'perfect');
        break;
      case 'strayTap':
        this.audio!.playStrayTap();
        break;
      case 'ornamentEarned':
        this.stage.addOrnament(event.ornamentIndex, event.golden, seconds);
        this.audio!.playOrnament(this.round!.song, event.golden);
        break;
      case 'phraseFinished':
        this.stage.reactToPhrase(event.rating === 'flawless' || event.rating === 'passed', seconds);
        break;
      case 'roundFinished':
        this.finishRound(event.won, seconds);
        break;
    }
  }

  private finishRound(won: boolean, seconds: number) {
    this.state = 'result';
    this.resultShownAt = seconds;
    this.stage.finishRound(won);
    this.audio!.playResult(this.round!.song, won);
    this.highScore.record(this.round!.score);
    this.highScore.save();
  }

  private currentSinger(): Singer | null {
    const { song } = this.round!;
    if (this.step < INTRO_STEPS - SINGER_LEAD_STEPS.santa || this.step >= endStep(song))
      return null;
    const position = phraseAt(song, this.step);
    const responseBegins = STEPS_PER_BAR - SINGER_LEAD_STEPS.elf;
    return position && position.stepInPhrase >= responseBegins ? 'elf' : 'santa';
  }
}
