/** Everything drawn on top of the 3D scene. Chooses what to show based on the game's state. */
import type { BandView, GameView, MetalView, StrumView } from '../GameView.ts';
import type { InputDeviceDetector } from '../InputDevice.ts';
import type { RhythmRound } from '../rules/RhythmRound.ts';
import type { GameEvent } from '../rules/types.ts';
import { INTRO_STEPS, STEPS_PER_PHRASE, endStep, phraseStart } from '../song/structure.ts';
import type { Sprites } from '../sprites.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import type { MetalEvent } from '../rules/MetalRound.ts';
import type { StrumEvent } from '../rules/StrumRound.ts';
import type { Lane } from '../song/MetalSong.ts';
import type { Direction } from '../song/StrumSong.ts';
import type { Transformation } from '../story/transformation.ts';
import { Highway } from './Highway.ts';
import { drawLyrics, drawVocals, vocalLineAt } from './Lyrics.ts';
import { drawBandResult, drawBandStatus, drawSongTitle, drawStrumHint } from './bandScreens.ts';
import { PAUSE_BUTTON_SPACE, drawPauseButton } from './PauseButton.ts';
import { drawCenteredText, drawText } from './PixelFont.ts';
import {
  drawEndingScreen,
  drawIntro,
  drawLoadingScreen,
  drawPauseOverlay,
  drawResultScreen,
  drawTitleScreen,
} from './screens.ts';
import { drawSongMenu } from './songMenu.ts';
import { StrumBoard } from './StrumBoard.ts';
import { StrumTutorial } from './StrumTutorial.ts';
import { ACCURACY_TEXTS, CONTROLS, RATING_TEXTS, TEXTS } from './texts.ts';
import { TIMELINE_BOTTOM, Timeline } from './Timeline.ts';
import { drawTransformation } from './transformationScreen.ts';

interface Feedback {
  text: string;
  color: string;
  shownAt: number;
}

const FEEDBACK_SECONDS = 0.7;
const SMALLEST_SHOWN_COMBO = 5;

export class Hud {
  private readonly context: CanvasRenderingContext2D;
  private readonly inputDevice: InputDeviceDetector;
  private readonly timeline: Timeline;
  private readonly highway: Highway;
  private readonly strumBoard: StrumBoard;
  private readonly strumTutorial: StrumTutorial;
  private readonly ornamentIcon: HTMLImageElement;
  private readonly logos: Record<Transformation['name'], HTMLImageElement>;
  private feedback: Feedback | null = null;

  constructor(canvas: HTMLCanvasElement, sprites: Sprites, inputDevice: InputDeviceDetector) {
    this.inputDevice = inputDevice;
    this.context = canvas.getContext('2d')!;
    this.timeline = new Timeline(this.context, sprites);
    this.highway = new Highway(this.context);
    this.strumBoard = new StrumBoard(this.context);
    this.strumTutorial = new StrumTutorial(this.context);
    this.ornamentIcon = sprites.tree.ornament.image;
    const { blackMetal, midsummer } = sprites.logos;
    this.logos = { blackMetal: blackMetal.image, midsummer: midsummer.image };
  }

  private get controls() {
    return CONTROLS[this.inputDevice.current];
  }

  clearFeedback() {
    this.feedback = null;
  }

  /** Shows a short comment about what the player just did. */
  showFeedback(event: GameEvent, seconds: number) {
    const show = (text: string, color: string) => {
      this.feedback = { text, color, shownAt: seconds };
    };
    if (event.type === 'noteHit') {
      const color = event.accuracy === 'perfect' ? COLORS.yellow : COLORS.lightBlue;
      show(ACCURACY_TEXTS[event.accuracy], color);
    } else if (event.type === 'strayTap') {
      show(TEXTS.strayTap, COLORS.red);
    } else if (event.type === 'phraseFinished') {
      const { rating } = event;
      const isPassed = rating === 'flawless' || rating === 'passed';
      const passedColor = rating === 'flawless' ? COLORS.yellow : COLORS.green;
      show(RATING_TEXTS[rating], isPassed ? passedColor : COLORS.red);
    }
  }

  /** Lights up one of the two buttons. */
  showPress(lane: Lane, seconds: number) {
    this.highway.showPress(lane, seconds);
  }

  showMetalFeedback(event: MetalEvent, seconds: number) {
    if (event.type === 'laneHit') this.highway.showHit(event.lane, seconds);
    if (event.type === 'laneMissed') this.highway.showMiss(event.lane, seconds);
  }

  /** The strings vibrate also when no note was hit. */
  showStrum(direction: Direction, seconds: number) {
    this.strumBoard.showStrum(direction, seconds);
    this.strumTutorial.showStrum(direction, seconds);
  }

  showStrumFeedback(event: StrumEvent, seconds: number) {
    if (event.type === 'strumHit') this.strumBoard.showHit(seconds);
    if (event.type === 'strumMissed' && event.wasChordWrong) {
      this.feedback = { text: TEXTS.wrongChord, color: COLORS.red, shownAt: seconds };
    }
  }

  draw(layout: ScreenLayout, view: GameView) {
    const { context } = this;
    context.clearRect(0, 0, layout.width, layout.height);
    if (view.state === 'loading') {
      drawLoadingScreen(context, layout, view, this.controls);
      return;
    }
    if (view.state === 'tutorial') {
      this.strumTutorial.draw(layout, view.seconds, view.canContinue, this.controls);
      return;
    }
    if (view.menu) {
      drawSongMenu(context, layout, view.menu, this.controls);
      return;
    }
    if (view.ending) {
      drawEndingScreen(context, layout, view, view.ending, this.controls);
      return;
    }
    if (view.transformation) {
      const logo = this.logos[view.transformation.name];
      drawTransformation(context, layout, view, view.transformation, logo, this.controls);
      if (view.state === 'paused') drawPauseOverlay(context, layout, this.controls);
      return;
    }
    if (view.metal) {
      this.drawMetal(layout, view, view.metal);
      return;
    }
    if (view.strum) {
      this.drawStrumming(layout, view, view.strum);
      return;
    }
    if (!view.round || view.state === 'title') {
      drawTitleScreen(context, layout, view, this.controls);
      return;
    }
    this.drawStatusBar(layout, view, view.round);
    if (view.result) {
      drawResultScreen(context, layout, view, view.round, view.result, this.controls);
      return;
    }
    this.drawSong(layout, view, view.round);
    if (view.state === 'paused') drawPauseOverlay(context, layout, this.controls);
  }

  private drawMetal(layout: ScreenLayout, view: GameView, metal: MetalView) {
    this.drawBandSong(layout, view, metal, () => {
      this.highway.draw(layout, metal, view.seconds, this.controls);
      const line = vocalLineAt(metal.round.song.vocals, metal.time);
      if (line) drawVocals(this.context, layout, line, metal.time);
      // Some songs begin to sing so soon that the title has to give way.
      else drawSongTitle(this.context, layout, metal);
    });
  }

  private drawStrumming(layout: ScreenLayout, view: GameView, strum: StrumView) {
    this.drawBandSong(layout, view, strum, () => {
      this.strumBoard.draw(layout, strum, view.seconds, this.controls);
      drawSongTitle(this.context, layout, strum);
      if (view.state !== 'paused') drawStrumHint(this.context, layout, strum, this.controls);
      this.drawFeedback(layout.safeTop + 104, view.seconds);
    });
  }

  private drawBandSong(
    layout: ScreenLayout,
    view: GameView,
    song: BandView,
    drawNotesAndTexts: () => void,
  ) {
    const { context } = this;
    drawBandStatus(context, layout, view, song);
    if (view.result) {
      drawBandResult(context, layout, view, song, view.result, this.controls);
      return;
    }
    drawNotesAndTexts();
    if (view.state === 'paused') drawPauseOverlay(context, layout, this.controls);
  }

  private drawStatusBar(layout: ScreenLayout, view: GameView, round: Readonly<RhythmRound>) {
    const { context } = this;
    const { width, safeTop } = layout;
    const y = safeTop + 9;
    drawText(context, `${round.score}`, 6, y, { color: COLORS.yellow });
    context.drawImage(this.ornamentIcon, Math.round(width / 2) - 22, safeTop + 3, 16, 17);
    drawText(context, `${round.ornaments}/${round.song.phrases.length}`, width / 2 - 4, y);
    const roundText = TEXTS.round(view.roundNumber);
    const hasPauseButton = view.state === 'playing' || view.state === 'paused';
    if (hasPauseButton) drawPauseButton(context, layout);
    const right = width - 6 - (hasPauseButton ? PAUSE_BUTTON_SPACE : 0);
    drawText(context, roundText, right, y, { align: 'right', color: COLORS.lightBlue });
  }

  private drawSong(layout: ScreenLayout, view: GameView, round: Readonly<RhythmRound>) {
    const { context } = this;
    const { step } = view;
    // The first phrase is visible already during the intro and the last one until the end.
    const lastPhrase = round.song.phrases.length - 1;
    const currentPhrase = Math.floor((step - INTRO_STEPS) / STEPS_PER_PHRASE);
    const phraseIndex = Math.max(0, Math.min(lastPhrase, currentPhrase));
    const stepInPhrase = step - phraseStart(phraseIndex);

    this.timeline.draw(layout, round, phraseIndex, stepInPhrase);
    const y = layout.safeTop + TIMELINE_BOTTOM;

    if (step < INTRO_STEPS) {
      // During a pause the menu button is in the same place.
      if (view.state !== 'paused') drawIntro(context, layout, step, this.controls);
    } else if (step < endStep(round.song)) {
      drawLyrics(context, layout, round, phraseIndex, stepInPhrase);
      if (stepInPhrase >= 13 && stepInPhrase < 17) {
        drawCenteredText(context, TEXTS.yourTurn, y + 10, 3, COLORS.yellow);
      }
    }

    // "Your turn" needs the same place just before the response.
    const isPlaceFree = stepInPhrase < 13 || stepInPhrase >= 16;
    if (isPlaceFree) this.drawFeedback(y + 12, view.seconds);

    if (round.combo >= SMALLEST_SHOWN_COMBO) {
      const style = { align: 'right', color: COLORS.orange } as const;
      drawText(context, TEXTS.combo(round.combo), layout.width - 6, y + 36, style);
    }
  }

  private drawFeedback(y: number, seconds: number) {
    if (!this.feedback) return;
    const { text, color, shownAt } = this.feedback;
    const age = seconds - shownAt;
    if (age >= FEEDBACK_SECONDS) return;
    const rise = Math.min(age * 30, 6);
    drawCenteredText(this.context, text, y - rise, 2, color);
  }
}
