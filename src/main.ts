/** Builds the parts of the game, connects them and runs the main loop. */
import { Game } from './Game.ts';
import { Hud } from './hud/Hud.ts';
import { listenForInput } from './Input.ts';
import { detectInputDevice } from './InputDevice.ts';
import { Progress } from './Progress.ts';
import { Settings } from './Settings.ts';
import { loadSprites } from './sprites.ts';
import { Stage } from './stage/Stage.ts';
import { Viewport } from './Viewport.ts';

const SOUND_SCHEDULING_INTERVAL_MS = 40;

async function main() {
  const stageCanvas = document.querySelector<HTMLCanvasElement>('#stage')!;
  const hudCanvas = document.querySelector<HTMLCanvasElement>('#hud')!;
  const safeAreaProbe = document.querySelector<HTMLElement>('#safe-area')!;

  const sprites = await loadSprites();
  const stage = new Stage(stageCanvas, sprites);
  const hud = new Hud(hudCanvas, sprites, detectInputDevice());
  const viewport = new Viewport([stageCanvas, hudCanvas], safeAreaProbe);
  viewport.onResize(({ width, height }) => stage.resize(width, height));

  // For trying things out: index.html?song=3 begins from the third act of the program in
  // songs/catalog.ts, which counts the transformations too.
  // Otherwise the player chooses from the songs that are open.
  const songNumber = Math.floor(Number(new URLSearchParams(location.search).get('song')));
  const firstRound = songNumber >= 1 ? songNumber : undefined;
  const game = new Game(stage, hud, viewport, new Progress(), new Settings(), firstRound);
  listenForInput({
    onTap: (timestamp, position, pointerId) => game.tap(timestamp, position, pointerId),
    onDrag: (timestamp, position, pointerId) => game.drag(timestamp, position, pointerId),
    onRelease: (timestamp, pointerId) => game.release(timestamp, pointerId),
    onStrumKey: (timestamp, direction) => game.strum(timestamp, direction),
    onChordKey: (timestamp, chord, isDown) => game.setChordKey(timestamp, chord, isDown),
    onLaneKey: (timestamp, lane) => game.press(timestamp, lane),
    onConfirm: (position) => game.confirm(position),
    onTogglePause: () => game.togglePause(),
    onMenuKey: () => game.returnToMenu(),
    onVocalsKey: () => game.toggleVocals(),
    onMove: (change) => game.moveSelection(change),
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) game.pause();
  });
  setInterval(() => game.scheduleSound(), SOUND_SCHEDULING_INTERVAL_MS);

  const runFrame = () => {
    requestAnimationFrame(runFrame);
    game.frame();
  };
  requestAnimationFrame(runFrame);

  // For trying things out in the browser's console: joulurytmi.view
  Object.assign(window, { joulurytmi: game });
}

main().catch((error) => {
  document.querySelector<HTMLElement>('#error')!.style.display = 'grid';
  throw error;
});
