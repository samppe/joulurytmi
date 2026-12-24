/**
 * The conductor: moves between the game's states and passes events from the rules to the sound,
 * the stage and the HUD.
 *
 *   title ──> menu ──> loading ──> playing ──> result ──> loading ...
 *     ▲                  ▲                         │
 *     │                  │                         ├──> after the last song of a chapter
 *     │                  │                         ▼
 *     │                  └──── finale <── transformation
 *     │
 *     └── ending <── after the last song of the last chapter
 *
 * The first strummed song begins with a tutorial, which comes before loading.
 *
 * The program in songs/catalog.ts tells what is played on each round. Everything that has music can be paused. A pause and a result also lead back to the menu.
 */
import { GameAudio } from './audio/GameAudio.ts';
import type { BandView, GameState, GameView, MenuView, ResultView } from './GameView.ts';
import type { Hud } from './hud/Hud.ts';
import { isOnMenuButton } from './hud/MenuButton.ts';
import { isOnPauseButton } from './hud/PauseButton.ts';
import { hasVocalsSwitch, menuItemAt } from './hud/songMenu.ts';
import type { Progress } from './Progress.ts';
import { MetalRound, type MetalEvent } from './rules/MetalRound.ts';
import { RhythmRound } from './rules/RhythmRound.ts';
import { StrumRound, type StrumEvent } from './rules/StrumRound.ts';
import { starsFor } from './rules/stars.ts';
import type { GameEvent } from './rules/types.ts';
import { beatAt } from './song/BandSong.ts';
import type { Lane, MetalSong } from './song/MetalSong.ts';
import type { Song } from './song/Song.ts';
import type { ChordButton, Direction, StrumSong } from './song/StrumSong.ts';
import {
  INTRO_STEPS,
  STEPS_PER_BAR,
  STEPS_PER_BEAT,
  endStep,
  phraseAt,
  secondsPerStep,
} from './song/structure.ts';
import { catalog, chapters, program } from './songs/catalog.ts';
import { tempoForRound } from './songs/index.ts';
import type { Singer, Stage } from './stage/Stage.ts';
import {
  CHRISTMAS,
  ENDING,
  METAL_SONG_LOOKS,
  SUMMER_SONG_LOOKS,
  lookDuring,
  type Look,
} from './story/looks.ts';
import type { Transformation } from './story/transformation.ts';
import type { Settings } from './Settings.ts';
import { StrumHands } from './StrumHands.ts';
import type { Point, Viewport } from './Viewport.ts';

/** Everybody dances at this speed when no song is playing. */
const IDLE_BEATS_PER_SECOND = 1.6;
const RESULT_LOCK_SECONDS = 1.3;
/** The singer changes slightly before the bar does, which prepares the player. */
const SINGER_LEAD_STEPS = { santa: 4, elf: 2 };
const LONGEST_FRAME_SECONDS = 0.1;
const SONG_TITLES = catalog.map(({ title }) => title);
/** The first strummed song has its own instructions. */
const TUTORIAL_ROUND = program.findIndex(({ kind }) => kind === 'strum') + 1;
/** A paused song of the band continues slightly earlier, so that the thumbs find the rhythm. */
const BAND_REWIND_SECONDS = 1.5;
/** The mouth closes slightly before the syllable ends, or else it would look open all the time. */
const MOUTH_CLOSING_SECONDS = 0.06;

export class Game {
  private readonly stage: Stage;
  private readonly hud: Hud;
  private readonly viewport: Viewport;
  private readonly progress: Progress;
  private readonly settings: Settings;
  /** Null before the first tap and during a pause. */
  private audio: GameAudio | null = null;
  private state: GameState = 'title';
  /** 1 is the first act of the program. */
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
  /** Null except during the strummed songs. */
  private strumRound: StrumRound | null = null;
  private readonly hands = new StrumHands();
  /** The latest touch was a swipe, so lifting the finger does not end the tutorial. */
  private isPracticing = false;
  private tempo = 0;
  /** Seconds from the start of the song. Stays still during a pause. */
  private songTime = 0;
  private step = 0;
  private transformation: Transformation | null = null;
  /** Null until a transformation begins. Stays still during a pause. */
  private transformationTime: number | null = null;
  /** When the result was shown or the loading began. */
  private waitingSince = 0;
  private lastFrameAt = performance.now();

  /**
   * @param firstRound for trying things out, starts without the menu: 6 goes to the
   *   first transformation, 7 to the first two-button song
   */
  constructor(
    stage: Stage,
    hud: Hud,
    viewport: Viewport,
    progress: Progress,
    settings: Settings,
    firstRound?: number,
  ) {
    this.stage = stage;
    this.hud = hud;
    this.viewport = viewport;
    this.progress = progress;
    this.settings = settings;
    this.roundNumber = Math.min(firstRound ?? 1, program.length);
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
      transformation: this.transformation,
      transformationTime: this.transformationTime,
      isLastOfChapter: program[this.roundNumber]?.kind === 'transformation',
      metal: this.metalRound && { ...this.bandSongView, round: this.metalRound },
      strum: this.strumRound && { ...this.bandSongView, round: this.strumRound },
      menu: this.state === 'menu' ? this.menuView : null,
      result: this.state === 'result' ? this.result : null,
      ending: this.state === 'ending' ? this.countStars() : null,
      canContinue: seconds - this.waitingSince > RESULT_LOCK_SECONDS,
    };
  }

  private get bandRound(): MetalRound | StrumRound | null {
    return this.metalRound ?? this.strumRound;
  }

  private get bandSongView(): Omit<BandView, 'round'> {
    const { chapter, number } = catalog.find(({ round }) => round === this.roundNumber)!;
    const songCount = chapters[chapter].length;
    return { time: this.songTime, chapter, songNumber: number, songCount };
  }

  private countStars() {
    const stars = SONG_TITLES.map((title) => this.progress.recordOf(title).stars);
    return { stars: stars.reduce((sum, count) => sum + count, 0), maxStars: stars.length * 3 };
  }

  private get menuView(): MenuView {
    const unlocked = this.progress.countUnlocked(SONG_TITLES);
    const songs = catalog.map(({ title, chapter, number }, index) => ({
      title,
      chapter,
      number,
      isUnlocked: index < unlocked,
      record: this.progress.recordOf(title),
    }));
    const { hasMetalVocals } = this.settings;
    return { songs, selectedIndex: this.selectedIndex, hasMetalVocals };
  }

  /** The strings can be tried already in the tutorial. */
  private get isStrumming(): boolean {
    return this.state === 'tutorial' || (this.state === 'playing' && this.strumRound !== null);
  }

  /** @param position where the page was touched, if it was */
  tap(timestamp: number, position?: Point, pointerId = 0) {
    if (this.state === 'tutorial') this.isPracticing = false;
    else if (this.state !== 'playing' || this.isPauseButtonAt(position)) return;
    if (this.isStrumming) {
      if (!position) return;
      this.hands.touch(pointerId, this.viewport.toPixels(position), this.viewport.layout);
      this.updateChord(timestamp);
      return;
    }
    if (this.metalRound) {
      if (position) this.press(timestamp, this.laneAt(position));
      return;
    }
    this.handleEvents(this.round!.tap(this.audio!.songTimeAt(timestamp)));
  }

  /** A finger moves on the screen. */
  drag(timestamp: number, position: Point, pointerId = 0) {
    if (!this.isStrumming) return;
    const pixels = this.viewport.toPixels(position);
    const strum = this.hands.move(pointerId, pixels, this.viewport.layout);
    this.updateChord(timestamp);
    if (strum) this.strum(timestamp, strum);
  }

  /** A finger was lifted. */
  release(timestamp: number, pointerId = 0) {
    this.hands.lift(pointerId);
    this.updateChord(timestamp);
  }

  strum(timestamp: number, direction: Direction) {
    if (!this.isStrumming) return;
    this.hud.showStrum(direction, performance.now() / 1000);
    if (this.state === 'tutorial') {
      this.isPracticing = true;
      return;
    }
    this.handleStrumEvents(this.strumRound!.strum(direction, this.audio!.songTimeAt(timestamp)));
  }

  setChordKey(timestamp: number, chord: ChordButton, isDown: boolean) {
    this.hands.setChordKey(chord, isDown);
    this.updateChord(timestamp);
  }

  private updateChord(timestamp: number) {
    if (this.state !== 'playing' || !this.strumRound) return;
    const time = this.audio!.songTimeAt(timestamp);
    this.handleStrumEvents(this.strumRound.hold(this.hands.chord, time));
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
    if (this.state === 'loading') {
      void this.startRound();
    } else if (this.state === 'title' && this.skipsMenu) {
      this.beginRound();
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
    } else if (this.state === 'ending' && this.view.canContinue) {
      this.showTitle();
    } else if (this.state === 'tutorial') {
      const isSwipe = position !== undefined && this.isPracticing;
      if (!isSwipe && this.view.canContinue) void this.startRound();
    } else if (this.state === 'finale') {
      this.roundNumber++;
      this.beginRound();
    }
  }

  /** Moves up or down in the menu. */
  moveSelection(change: number) {
    if (this.state !== 'menu') return;
    const last = this.progress.countUnlocked(SONG_TITLES) - 1;
    this.selectedIndex = Math.min(last, Math.max(0, this.selectedIndex + change));
  }

  /** Turns the vocals of the metal songs on or off, when the menu shows the switch. */
  toggleVocals() {
    if (this.state === 'menu' && hasVocalsSwitch(this.menuView)) this.settings.toggleMetalVocals();
  }

  returnToMenu() {
    if (this.isMenuButtonShown) this.showMenu();
  }

  togglePause() {
    if (this.state === 'menu') this.state = 'title';
    else if (this.state === 'tutorial') this.showMenu();
    else if (this.view.result && this.view.canContinue) this.showMenu();
    else if (this.state === 'paused') void this.resume();
    else this.pause();
  }

  pause() {
    // The music of the transformation may still be playing. A tap opens the sound again.
    if (this.state === 'tutorial') this.closeAudio();
    if (!['playing', 'transformation', 'finale'].includes(this.state)) return;
    this.state = 'paused';
    this.hands.reset();
    this.closeAudio();
  }

  /** Call on every animation frame. */
  frame() {
    const now = performance.now();
    const seconds = now / 1000;
    const deltaSeconds = Math.min((now - this.lastFrameAt) / 1000, LONGEST_FRAME_SECONDS);
    this.lastFrameAt = now;

    if (this.state === 'playing') {
      if (this.bandRound) this.advanceBandSong(now);
      else this.advanceSong(now);
    }
    if (this.state === 'transformation' || this.state === 'finale') this.advanceTransformation(now);
    if (this.state !== 'paused' && this.transformation && this.transformationTime !== null) {
      const { musicAt, beatsPerSecond } = this.transformation;
      const time = this.transformationTime;
      const beat = Math.max(0, time - musicAt) * beatsPerSecond;
      const darkness = this.transformation.darknessAt(time);
      const shake = this.transformation.shakeAt(time);
      const starFlight = this.transformation.starFlightAt(time);
      const singer = null;
      this.stage.render({ seconds, deltaSeconds, beat, singer, darkness, shake, starFlight });
    } else if (this.state !== 'paused') {
      const isPlaying = this.state === 'playing';
      const beat = isPlaying ? this.currentBeat() : seconds * IDLE_BEATS_PER_SECOND;
      const singer = isPlaying && !this.bandRound ? this.currentSinger() : null;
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
  private get isMenuButtonShown(): boolean {
    return this.state === 'paused' || (this.state === 'result' && this.view.canContinue);
  }

  private isMenuButtonAt(position?: Point): boolean {
    if (!position || !this.isMenuButtonShown) return false;
    return isOnMenuButton(this.viewport.toPixels(position), this.viewport.layout);
  }

  private laneAt(position: Point): Lane {
    const isLeft = this.viewport.toPixels(position).x < this.viewport.layout.width / 2;
    return isLeft ? 'left' : 'right';
  }

  private currentBeat(): number {
    if (this.bandRound) return beatAt(this.bandRound.song, this.songTime);
    return this.step / STEPS_PER_BEAT;
  }

  private leaveResult() {
    const { won } = this.bandRound ?? this.round!;
    if (won && this.roundNumber === program.length) {
      this.showEnding();
      return;
    }
    this.isRetry = !won;
    if (won) this.roundNumber++;
    void this.startRound();
  }

  private showEnding() {
    this.metalRound = null;
    this.strumRound = null;
    this.state = 'ending';
    this.waitingSince = performance.now() / 1000;
    this.stage.wear(ENDING);
    this.audio?.playEnding();
  }

  private showTitle() {
    this.stopShow();
    this.state = 'title';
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
    let index: number | null = this.selectedIndex;
    if (position) {
      const pixels = this.viewport.toPixels(position);
      const item = menuItemAt(pixels, this.menuView, this.viewport.layout);
      if (item?.type === 'chapter') {
        this.showChapter(item.firstIndex);
        return;
      }
      if (item?.type === 'vocals') {
        this.toggleVocals();
        return;
      }
      index = item?.index ?? null;
    }
    if (index === null || index >= this.progress.countUnlocked(SONG_TITLES)) return;
    this.selectedIndex = index;
    const { round, title } = catalog[index];
    // Nobody should miss a transformation, which also tells how the next songs are played.
    const isAfterTransformation = program[round - 2]?.kind === 'transformation';
    const isNew = this.progress.recordOf(title).score === 0;
    this.roundNumber = isAfterTransformation && isNew ? round - 1 : round;
    this.beginRound();
  }

  /** Opens another page of the menu, if at least its first song is open. */
  private showChapter(firstIndex: number) {
    if (firstIndex < this.progress.countUnlocked(SONG_TITLES)) this.selectedIndex = firstIndex;
  }

  /** Everything returns to how it was before the first song. */
  private stopShow() {
    this.closeAudio();
    this.skipsMenu = false;
    this.isRetry = false;
    this.clearRound();
    this.stage.wear(CHRISTMAS);
    this.stage.startRound();
  }

  private closeAudio() {
    this.audio?.close();
    this.audio = null;
  }

  private clearRound() {
    this.round = null;
    this.metalRound = null;
    this.strumRound = null;
    this.hands.reset();
    this.transformation = null;
    this.transformationTime = null;
  }

  /** Starts the round, or first tells how it is played. */
  private beginRound() {
    if (this.roundNumber === TUTORIAL_ROUND) this.showTutorial();
    else void this.startRound();
  }

  private showTutorial() {
    this.clearRound();
    this.stage.wear(SUMMER_SONG_LOOKS[0]);
    this.stage.startRound();
    this.isPracticing = false;
    this.waitingSince = performance.now() / 1000;
    this.state = 'tutorial';
  }

  private async startRound() {
    this.state = 'loading';
    this.waitingSince = performance.now() / 1000;
    if (!(await this.openAudio())) return;
    this.clearRound();
    this.songTime = 0;
    this.hud.clearFeedback();
    const act = program[this.roundNumber - 1];
    if (act.kind === 'transformation') this.startTransformation(act.transformation);
    else if (act.kind === 'metal') this.startMetalSong(act.song);
    else if (act.kind === 'strum') this.startStrumSong(act.song);
    else this.startSungSong(act.song);
    if (document.hidden) this.pause();
  }

  private startSungSong(song: Song) {
    this.tempo = tempoForRound(song, this.roundNumber);
    this.round = new RhythmRound(song, this.tempo);
    this.step = 0;
    this.startSongMusic();
    this.stage.wear(this.lookOfPhrase(-1));
    this.stage.startRound();
    this.state = 'playing';
  }

  private async resume() {
    if (!(await this.openAudio())) return;
    if (this.transformation) {
      this.audio!.startTransformation(this.transformation, this.transformationTime!);
      this.state = 'transformation';
    } else if (this.metalRound) {
      this.audio!.startMetalSong(this.metalRound.song, this.songTime - BAND_REWIND_SECONDS);
      this.state = 'playing';
    } else if (this.strumRound) {
      // The thumbs may have been lifted during the pause.
      this.strumRound.hold(null, this.songTime);
      this.audio!.startStrumSong(this.strumRound.song, this.songTime - BAND_REWIND_SECONDS);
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

  private startTransformation(transformation: Transformation) {
    this.transformation = transformation;
    this.transformationTime = 0;
    this.audio!.startTransformation(transformation, 0);
    if (transformation.startLook) this.stage.wear(transformation.startLook);
    this.stage.startTransformation();
    this.state = 'transformation';
  }

  private startMetalSong(wholeSong: MetalSong) {
    // Without the vocals there is nothing to hear, to read or to move the mouths to.
    const song = this.settings.hasMetalVocals ? wholeSong : { ...wholeSong, vocals: [] };
    this.metalRound = new MetalRound(song);
    this.audio!.startMetalSong(song);
    this.startBandSong(METAL_SONG_LOOKS);
  }

  private startStrumSong(song: StrumSong) {
    this.strumRound = new StrumRound(song);
    this.audio!.startStrumSong(song);
    this.startBandSong(SUMMER_SONG_LOOKS);
  }

  private startBandSong(looks: readonly Look[]) {
    this.stage.wear(looks[this.bandSongView.songNumber - 1]);
    this.stage.startRound();
    this.state = 'playing';
  }

  private advanceBandSong(now: number) {
    if (this.audio!.isStuck()) {
      this.pause();
      return;
    }
    this.scheduleSound();
    const previousTime = this.songTime;
    this.songTime = this.audio!.songTimeAt(now);
    if (this.metalRound) {
      this.moveMouths(this.metalRound.song, previousTime);
      this.handleMetalEvents(this.metalRound.update(this.songTime));
    } else {
      this.handleStrumEvents(this.strumRound!.update(this.songTime));
    }
  }

  /** The band sings by itself, however well the player plays. */
  private moveMouths({ vocals }: MetalSong, previousTime: number) {
    const seconds = performance.now() / 1000;
    for (const { singers, notes } of vocals) {
      for (const { time, duration } of notes) {
        if (time <= previousTime || time > this.songTime) continue;
        for (const name of singers) {
          this.stage.openMouth(name, seconds, duration - MOUTH_CLOSING_SECONDS);
        }
      }
    }
  }

  private handleMetalEvents(events: MetalEvent[]) {
    const seconds = performance.now() / 1000;
    for (const event of events) {
      this.hud.showMetalFeedback(event, seconds);
      switch (event.type) {
        case 'laneHit': {
          const player = event.lane === 'left' ? 'santa' : 'elf';
          this.audio!.setGuitarsAudible(true);
          this.stage.strum(player, seconds);
          // When nobody sings, they shout along with their own notes.
          if (this.metalRound!.song.vocals.length === 0) this.stage.openMouth(player, seconds);
          break;
        }
        case 'laneMissed':
          this.audio!.setGuitarsAudible(false);
          break;
        case 'strayPress':
          this.audio!.playStrayTap();
          break;
        case 'songFinished':
          this.finishBandSong(event.won, seconds);
          break;
      }
    }
  }

  private handleStrumEvents(events: StrumEvent[]) {
    const seconds = performance.now() / 1000;
    for (const event of events) {
      this.hud.showStrumFeedback(event, seconds);
      switch (event.type) {
        case 'strumHit':
          this.audio!.setGuitarsAudible(true);
          this.stage.strum('elf', seconds);
          this.stage.openMouth('elf', seconds);
          if (event.direction === 'down') this.stage.sing('santa', seconds);
          break;
        case 'strumMissed':
          this.audio!.setGuitarsAudible(false);
          break;
        case 'strayStrum':
          this.audio!.playStrayTap();
          break;
        case 'songFinished':
          this.finishBandSong(event.won, seconds);
          break;
      }
    }
  }

  private finishBandSong(won: boolean, seconds: number) {
    this.showResult(this.bandRound!, seconds);
    this.stage.finishRound(won, seconds);
    if (!won) this.audio!.stopBand();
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
    const { changes, musicAt, finaleAt } = this.transformation!;
    for (const { at, look } of changes) {
      if (previousTime >= at || time < at) continue;
      if (at === musicAt) this.stage.finishTransformation(look);
      else this.stage.wear(look);
    }
    if (time >= finaleAt) this.state = 'finale';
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

  private showResult(round: RhythmRound | MetalRound | StrumRound, seconds: number) {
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
