/**
 * The conductor: moves between the game's states and passes events from the rules to the sound,
 * the stage and the HUD.
 *
 *   title ──> menu ──> loading ──> playing ──> result ──> loading ...
 *     ▲                                 │
 *     │                                 ▼ after the last sung song
 *     │   loading <── finale <── transformation
 *     │      │
 *     │      ▼
 *     └── playing and result, now with the two-button songs
 *
 * Everything that has music can be paused. A pause and a result also lead back to the menu.
 */
import { GameAudio } from './audio/GameAudio.ts';
import type { GameState, GameView, MenuView, ResultView } from './GameView.ts';
import type { Hud } from './hud/Hud.ts';
import { isOnMenuButton } from './hud/MenuButton.ts';
import { isOnPauseButton } from './hud/PauseButton.ts';
import { songAt } from './hud/songMenu.ts';
import type { Progress } from './Progress.ts';
import { MetalRound, type MetalEvent } from './rules/MetalRound.ts';
import { RhythmRound } from './rules/RhythmRound.ts';
import { starsFor } from './rules/stars.ts';
import type { GameEvent } from './rules/types.ts';
import { beatAt, type Lane } from './song/MetalSong.ts';
import {
  INTRO_STEPS,
  STEPS_PER_BAR,
  STEPS_PER_BEAT,
  endStep,
  phraseAt,
  secondsPerStep,
} from './song/structure.ts';
import { TRANSFORMATION_ROUND, catalog } from './songs/catalog.ts';
import { songForRound, songs, tempoForRound } from './songs/index.ts';
import { metalSongs } from './songs/metal/index.ts';
import type { Singer, Stage } from './stage/Stage.ts';
import { CHRISTMAS, METAL, METAL_SONG_LOOKS, lookDuring, type Look } from './story/looks.ts';
import { BEATS_PER_SECOND, FINALE_AT, METAL_AT, darknessAt } from './story/transformation.ts';
import type { Point, Viewport } from './Viewport.ts';

/** Everybody dances at this speed when no song is playing. */
const IDLE_BEATS_PER_SECOND = 1.6;
const RESULT_LOCK_SECONDS = 1.3;
/** The singer changes slightly before the bar does, which prepares the player. */
const SINGER_LEAD_STEPS = { santa: 4, elf: 2 };
const LONGEST_FRAME_SECONDS = 0.1;
const SONG_TITLES = catalog.map(({ title }) => title);
/** A paused two-button song continues slightly earlier, so that the thumbs find the rhythm. */
const METAL_REWIND_SECONDS = 1.5;

export class Game {
  private readonly stage: Stage;
  private readonly hud: Hud;
  private readonly viewport: Viewport;
  private readonly progress: Progress;
  /** Null before the first tap and during a pause. */
  private audio: GameAudio | null = null;
  private state: GameState = 'title';
  /** The sung songs come first, then the transformation and the two-button songs. */
  private roundNumber: number;
  /** The title leads to the menu, unless a certain round was asked for. */
  private skipsMenu: boolean;
  private selectedIndex = 0;
  /** The player lost this song and is trying it again. */
  private isRetry = false;
  private result: ResultView | null = null;
  private round: RhythmRound | null = null;
  /** Null except during the two-button songs. */
  private metalRound: MetalRound | null = null;
  private tempo = 0;
  /** Seconds from the start of the song. Stays still during a pause. */
  private songTime = 0;
  private step = 0;
  /** Null until the transformation begins. Stays still during a pause. */
  private transformationTime: number | null = null;
  /** When the result was shown or the loading began. */
  private waitingSince = 0;
  private lastFrameAt = performance.now();

  /**
   * @param firstRound for trying things out, starts without the menu: 6 goes to the
   *   transformation, 7 to the first two-button song
   */
  constructor(stage: Stage, hud: Hud, viewport: Viewport, progress: Progress, firstRound?: number) {
    this.stage = stage;
    this.hud = hud;
    this.viewport = viewport;
    this.progress = progress;
    this.roundNumber = firstRound ?? 1;
    this.skipsMenu = firstRound !== undefined;
  }

  get view(): GameView {
    const seconds = performance.now() / 1000;
    return {
      state: this.state,
      seconds,
      roundNumber: this.roundNumber,
      round: this.round,
      step: this.step,
      transformationTime: this.transformationTime,
      isLastSong: this.roundNumber === songs.length,
      metal: this.metalRound && {
        round: this.metalRound,
        time: this.songTime,
        songNumber: this.roundNumber - TRANSFORMATION_ROUND,
        songCount: metalSongs.length,
      },
      menu: this.state === 'menu' ? this.menuView : null,
      result: this.state === 'result' ? this.result : null,
      canContinue: seconds - this.waitingSince > RESULT_LOCK_SECONDS,
    };
  }

  private get menuView(): MenuView {
    const unlocked = this.progress.countUnlocked(SONG_TITLES);
    const songs = catalog.map(({ title, isMetal }, index) => ({
      title,
      isMetal,
      isUnlocked: index < unlocked,
      record: this.progress.recordOf(title),
    }));
    return { songs, selectedIndex: this.selectedIndex };
  }

  /** @param position where the page was touched, if it was */
  tap(timestamp: number, position?: Point) {
    if (this.state !== 'playing' || this.isPauseButtonAt(position)) return;
    if (this.metalRound) {
      if (position) this.press(timestamp, this.laneAt(position));
      return;
    }
    this.handleEvents(this.round!.tap(this.audio!.songTimeAt(timestamp)));
  }

  /** One of the two buttons was pressed. */
  press(timestamp: number, lane: Lane) {
    if (this.state === 'menu') this.moveSelection(lane === 'left' ? -1 : 1);
    if (this.state !== 'playing' || !this.metalRound) return;
    this.hud.showPress(lane, performance.now() / 1000);
    this.handleMetalEvents(this.metalRound.press(lane, this.audio!.songTimeAt(timestamp)));
  }

  confirm(position?: Point) {
    // Loading can be retried, in case the system refused to start the sound.
    if (this.state === 'loading' || (this.state === 'title' && this.skipsMenu)) {
      void this.startRound();
    } else if (this.state === 'title') {
      this.showMenu();
    } else if (this.state === 'menu') {
      this.chooseSong(position);
    } else if (this.isMenuButtonAt(position)) {
      this.showMenu();
    } else if (this.state === 'paused') {
      void this.resume();
    } else if (this.state === 'playing' && this.isPauseButtonAt(position)) {
      this.pause();
    } else if (this.state === 'result' && this.view.canContinue) {
      this.leaveResult();
    } else if (this.state === 'finale') {
      this.roundNumber++;
      void this.startRound();
    }
  }

  /** Moves up or down in the menu. */
  moveSelection(change: number) {
    if (this.state !== 'menu') return;
    const last = this.progress.countUnlocked(SONG_TITLES) - 1;
    this.selectedIndex = Math.min(last, Math.max(0, this.selectedIndex + change));
  }

  togglePause() {
    if (this.state === 'menu') this.state = 'title';
    else if (this.view.result && this.view.canContinue) this.showMenu();
    else if (this.state === 'paused') void this.resume();
    else this.pause();
  }

  pause() {
    if (!['playing', 'transformation', 'finale'].includes(this.state)) return;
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

    if (this.state === 'playing') {
      if (this.metalRound) this.advanceMetalSong(now);
      else this.advanceSong(now);
    }
    if (this.state === 'transformation' || this.state === 'finale') this.advanceTransformation(now);
    if (this.state !== 'paused' && this.transformationTime !== null) {
      const beat = Math.max(0, this.transformationTime - METAL_AT) * BEATS_PER_SECOND;
      const darkness = darknessAt(this.transformationTime);
      this.stage.render({ seconds, deltaSeconds, beat, singer: null, darkness });
    } else if (this.state !== 'paused') {
      const isPlaying = this.state === 'playing';
      const beat = isPlaying ? this.currentBeat() : seconds * IDLE_BEATS_PER_SECOND;
      const singer = isPlaying && !this.metalRound ? this.currentSinger() : null;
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

  /** The button is shown during a pause and after a song. */
  private isMenuButtonAt(position?: Point): boolean {
    const isShown = this.state === 'paused' || (this.state === 'result' && this.view.canContinue);
    if (!position || !isShown) return false;
    return isOnMenuButton(this.viewport.toPixels(position), this.viewport.layout);
  }

  private laneAt(position: Point): Lane {
    const isLeft = this.viewport.toPixels(position).x < this.viewport.layout.width / 2;
    return isLeft ? 'left' : 'right';
  }

  private currentBeat(): number {
    if (this.metalRound) return beatAt(this.metalRound.song, this.songTime);
    return this.step / STEPS_PER_BEAT;
  }

  private leaveResult() {
    const { won } = this.metalRound ?? this.round!;
    if (won && this.roundNumber === TRANSFORMATION_ROUND + metalSongs.length) {
      this.stopShow();
      this.state = 'title';
      return;
    }
    this.isRetry = !won;
    if (won) this.roundNumber++;
    void this.startRound();
  }

  /** The song that was just played is selected, or the newest one when coming from the title. */
  private showMenu() {
    const playedIndex = catalog.findIndex(({ round }) => round === this.roundNumber);
    const newestIndex = this.progress.countUnlocked(SONG_TITLES) - 1;
    const isFromTitle = this.state === 'title';
    this.selectedIndex = isFromTitle || playedIndex < 0 ? newestIndex : playedIndex;
    this.stopShow();
    this.state = 'menu';
  }

  private chooseSong(position?: Point) {
    const index = position
      ? songAt(this.viewport.toPixels(position), catalog.length, this.viewport.layout)
      : this.selectedIndex;
    if (index === null || index >= this.progress.countUnlocked(SONG_TITLES)) return;
    this.selectedIndex = index;
    const { round, title } = catalog[index];
    // Nobody should miss the transformation, which also tells how the two buttons work.
    const isFirstMetalSong = round === TRANSFORMATION_ROUND + 1;
    const isNew = this.progress.recordOf(title).score === 0;
    this.roundNumber = isFirstMetalSong && isNew ? TRANSFORMATION_ROUND : round;
    void this.startRound();
  }

  /** Everything returns to how it was before the first song. */
  private stopShow() {
    this.audio?.close();
    this.audio = null;
    this.skipsMenu = false;
    this.isRetry = false;
    this.round = null;
    this.metalRound = null;
    this.transformationTime = null;
    this.stage.wear(CHRISTMAS);
    this.stage.startRound();
  }

  private async startRound() {
    this.state = 'loading';
    this.waitingSince = performance.now() / 1000;
    if (!(await this.openAudio())) return;
    if (this.roundNumber === TRANSFORMATION_ROUND) {
      this.startTransformation();
      return;
    }
    if (this.roundNumber > TRANSFORMATION_ROUND) {
      this.startMetalSong();
      return;
    }

    const song = songForRound(this.roundNumber);
    const tempo = tempoForRound(song, this.roundNumber);
    this.round = new RhythmRound(song, tempo);
    this.tempo = tempo;
    this.songTime = 0;
    this.step = 0;
    this.startSongMusic();
    this.stage.wear(this.lookOfPhrase(-1));
    this.stage.startRound();
    this.hud.clearFeedback();
    this.state = 'playing';
    if (document.hidden) this.pause();
  }

  private async resume() {
    if (!(await this.openAudio())) return;
    if (this.transformationTime !== null) {
      this.audio!.startTransformation(this.transformationTime);
      this.state = 'transformation';
    } else if (this.metalRound) {
      this.audio!.startMetalSong(this.metalRound.song, this.songTime - METAL_REWIND_SECONDS);
      this.state = 'playing';
    } else {
      this.startSongMusic();
      this.state = 'playing';
    }
    if (document.hidden) this.pause();
  }

  private startSongMusic() {
    const soundOfPhrase = (phraseIndex: number) => this.lookOfPhrase(phraseIndex).sound;
    this.audio!.startSong(this.round!.song, this.tempo, soundOfPhrase, this.songTime);
  }

  /** @param phraseIndex negative during the intro */
  private lookOfPhrase(phraseIndex: number): Look {
    return lookDuring(this.roundNumber, phraseIndex, this.isRetry);
  }

  private startTransformation() {
    this.transformationTime = 0;
    this.audio!.startTransformation(0);
    this.stage.startTransformation();
    this.state = 'transformation';
    if (document.hidden) this.pause();
  }

  private startMetalSong() {
    const index = Math.min(this.roundNumber - TRANSFORMATION_ROUND, metalSongs.length) - 1;
    this.metalRound = new MetalRound(metalSongs[index]);
    this.transformationTime = null;
    this.songTime = 0;
    this.audio!.startMetalSong(this.metalRound.song);
    this.stage.wear(METAL_SONG_LOOKS[index]);
    this.stage.startRound();
    this.hud.clearFeedback();
    this.state = 'playing';
    if (document.hidden) this.pause();
  }

  private advanceMetalSong(now: number) {
    if (this.audio!.isStuck()) {
      this.pause();
      return;
    }
    this.scheduleSound();
    this.songTime = this.audio!.songTimeAt(now);
    this.handleMetalEvents(this.metalRound!.update(this.songTime));
  }

  private handleMetalEvents(events: MetalEvent[]) {
    const seconds = performance.now() / 1000;
    for (const event of events) {
      this.hud.showMetalFeedback(event, seconds);
      switch (event.type) {
        case 'laneHit':
          this.audio!.setGuitarsAudible(true);
          this.stage.strum(event.lane === 'left' ? 'santa' : 'elf', seconds);
          break;
        case 'laneMissed':
          this.audio!.setGuitarsAudible(false);
          break;
        case 'strayPress':
          this.audio!.playStrayTap();
          break;
        case 'metalFinished':
          this.showResult(this.metalRound!, seconds);
          this.stage.finishRound(event.won, seconds);
          if (!event.won) this.audio!.stopMetalSong();
          break;
      }
    }
  }

  private advanceTransformation(now: number) {
    if (this.audio!.isStuck()) {
      this.pause();
      return;
    }
    this.scheduleSound();
    const previousTime = this.transformationTime!;
    // The clock starts slightly below zero and may be corrected backwards.
    const time = Math.max(previousTime, this.audio!.songTimeAt(now));
    this.transformationTime = time;
    if (previousTime < METAL_AT && time >= METAL_AT) this.stage.finishTransformation(METAL);
    if (time >= FINALE_AT) this.state = 'finale';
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
    const phraseIndex = phraseAt(this.round!.song, this.step)?.phraseIndex;
    if (phraseIndex !== undefined) this.stage.wearSoon(this.lookOfPhrase(phraseIndex));
    this.handleEvents(this.round!.update(this.songTime));
  }

  private handleEvents(events: GameEvent[]) {
    for (const event of events) this.handleEvent(event);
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
    this.showResult(this.round!, seconds);
    this.stage.finishRound(won, seconds);
    this.audio!.playResult(this.round!.song, won);
  }

  private showResult(round: RhythmRound | MetalRound, seconds: number) {
    const { score, won, song } = round;
    const stars = starsFor(round);
    const isNewRecord = this.progress.save(song.title, { score, stars, won });
    const { score: highScore } = this.progress.recordOf(song.title);
    this.result = { stars, highScore, isNewRecord };
    this.state = 'result';
    this.waitingSince = seconds;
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
