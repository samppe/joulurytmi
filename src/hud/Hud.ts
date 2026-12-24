/** Everything drawn on top of the 3D scene. Chooses what to show based on the game's state. */
import type { GameView, MetalView } from '../GameView.ts';
import type { RhythmRound } from '../rules/RhythmRound.ts';
import type { GameEvent } from '../rules/types.ts';
import { INTRO_STEPS, STEPS_PER_PHRASE, endStep, phraseStart } from '../song/structure.ts';
import type { Sprites } from '../sprites.ts';
import type { ScreenLayout } from '../Viewport.ts';
import { COLORS } from './colors.ts';
import type { MetalEvent } from '../rules/MetalRound.ts';
import type { Lane } from '../song/MetalSong.ts';
import { drawFinale } from './finale.ts';
import { Highway } from './Highway.ts';
import { drawLyrics } from './Lyrics.ts';
import { drawMetalResult, drawMetalStatus, drawSongTitle } from './metalScreens.ts';
import { PAUSE_BUTTON_SPACE, drawPauseButton } from './PauseButton.ts';
import { drawCenteredText, drawText } from './PixelFont.ts';
import {
  drawIntro,
  drawLoadingScreen,
  drawPauseOverlay,
  drawResultScreen,
  drawTitleScreen,
} from './screens.ts';
import { drawSongMenu } from './songMenu.ts';
import { ACCURACY_TEXTS, RATING_TEXTS, TEXTS } from './texts.ts';
import { TIMELINE_BOTTOM, Timeline } from './Timeline.ts';

interface Feedback {
  text: string;
  color: string;
  shownAt: number;
}

const FEEDBACK_SECONDS = 0.7;
const SMALLEST_SHOWN_COMBO = 5;

export class Hud {
  private readonly context: CanvasRenderingContext2D;
  private readonly timeline: Timeline;
  private readonly highway: Highway;
  private readonly ornamentIcon: HTMLImageElement;
  private readonly metalLogo: HTMLImageElement;
  private feedback: Feedback | null = null;

  constructor(canvas: HTMLCanvasElement, sprites: Sprites) {
    this.context = canvas.getContext('2d')!;
    this.timeline = new Timeline(this.context, sprites);
    this.highway = new Highway(this.context);
    this.ornamentIcon = sprites.tree.ornament.image;
    this.metalLogo = sprites.finale.logo.image;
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

  draw(layout: ScreenLayout, view: GameView) {
    const { context } = this;
    context.clearRect(0, 0, layout.width, layout.height);
    if (view.state === 'loading') {
      drawLoadingScreen(context, layout, view);
      return;
    }
    if (view.menu) {
      drawSongMenu(context, layout, view.menu);
      return;
    }
    if (view.transformationTime !== null) {
      drawFinale(context, layout, view, view.transformationTime, this.metalLogo);
      if (view.state === 'paused') drawPauseOverlay(context, layout);
      return;
    }
    if (view.metal) {
      this.drawMetal(layout, view, view.metal);
      return;
    }
    if (!view.round || view.state === 'title') {
      drawTitleScreen(context, layout, view);
      return;
    }
    this.drawStatusBar(layout, view, view.round);
    if (view.result) {
      drawResultScreen(context, layout, view, view.round, view.result);
      return;
    }
    this.drawSong(layout, view, view.round);
    if (view.state === 'paused') drawPauseOverlay(context, layout);
  }

  private drawMetal(layout: ScreenLayout, view: GameView, metal: MetalView) {
    const { context } = this;
    drawMetalStatus(context, layout, view, metal);
    if (view.result) {
      drawMetalResult(context, layout, view, metal, view.result);
      return;
    }
    this.highway.draw(layout, metal, view.seconds);
    drawSongTitle(context, layout, metal);
    if (view.state === 'paused') drawPauseOverlay(context, layout);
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
      if (view.state !== 'paused') drawIntro(context, layout, step);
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
