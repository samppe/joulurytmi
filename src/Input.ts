/** Turns touches, clicks and key presses into the actions of the game. */
import type { Lane } from './song/MetalSong.ts';
import type { Point } from './Viewport.ts';

export interface InputActions {
  /**
   * Hits a note. Fired as early as possible, with the performance.now() time of the touch.
   * The position on the page is missing when a key was used.
   */
  onTap(timestamp: number, position?: Point): void;
  /** One of the keys that stand for the two buttons was pressed. */
  onLaneKey(timestamp: number, lane: Lane): void;
  /**
   * Starts or continues the game, or presses a button on the screen. Fired when the finger is
   * lifted, because browsers allow sound to start only then.
   */
  onConfirm(position?: Point): void;
  onTogglePause(): void;
  /** Moves up (-1) or down (1) in a list. */
  onMove(change: number): void;
}

const TAP_KEYS = ['Space', 'Enter'];
const LANE_KEYS: Record<string, Lane> = {
  ArrowLeft: 'left',
  KeyF: 'left',
  ArrowRight: 'right',
  KeyJ: 'right',
};
const MOVE_KEYS: Record<string, number> = { ArrowUp: -1, ArrowDown: 1 };
const PAUSE_KEYS = ['Escape', 'KeyP'];
const LONGEST_BELIEVABLE_DELAY_MS = 150;

export function listenForInput(actions: InputActions) {
  const { onTap, onLaneKey, onConfirm, onTogglePause, onMove } = actions;
  addEventListener('pointerdown', (event) => {
    if (event.button === 0) onTap(timestampOf(event), positionOf(event));
  });
  addEventListener('pointerup', (event) => {
    if (event.button === 0) onConfirm(positionOf(event));
  });
  addEventListener('keydown', (event) => {
    if (event.code in MOVE_KEYS) onMove(MOVE_KEYS[event.code]);
    if (event.repeat) return;
    if (PAUSE_KEYS.includes(event.code)) onTogglePause();
    if (event.code in LANE_KEYS) onLaneKey(timestampOf(event), LANE_KEYS[event.code]);
    if (!TAP_KEYS.includes(event.code)) return;
    event.preventDefault();
    onTap(timestampOf(event));
    onConfirm();
  });
  preventBrowserGestures();
}

/** Prefers the moment of the touch itself over the moment the browser reported it. */
function timestampOf(event: Event): number {
  const now = performance.now();
  const delay = now - event.timeStamp;
  return delay >= 0 && delay < LONGEST_BELIEVABLE_DELAY_MS ? event.timeStamp : now;
}

const positionOf = (event: PointerEvent): Point => ({ x: event.clientX, y: event.clientY });

function preventBrowserGestures() {
  addEventListener('contextmenu', (event) => event.preventDefault());
  addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });
}
