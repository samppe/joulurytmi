/** Turns touches, clicks and key presses into the actions of the game. */
import type { Lane } from './song/MetalSong.ts';
import type { ChordButton, Direction } from './song/StrumSong.ts';
import type { Point } from './Viewport.ts';

export interface InputActions {
  /**
   * Hits a note. Fired as early as possible, with the performance.now() time of the touch.
   * The position on the page and the finger are missing when a key was used.
   */
  onTap(timestamp: number, position?: Point, pointerId?: number): void;
  /** A finger moves on the screen. */
  onDrag(timestamp: number, position: Point, pointerId: number): void;
  /** A finger was lifted. */
  onRelease(timestamp: number, pointerId: number): void;
  onStrumKey(timestamp: number, direction: Direction): void;
  onChordKey(timestamp: number, chord: ChordButton, isDown: boolean): void;
  /** One of the keys that stand for the two buttons was pressed. */
  onLaneKey(timestamp: number, lane: Lane): void;
  /**
   * Starts or continues the game, or presses a button on the screen. Fired when the finger is
   * lifted, because browsers allow sound to start only then.
   */
  onConfirm(position?: Point): void;
  onTogglePause(): void;
  /** Does the same as the button that leads to the song menu. */
  onMenuKey(): void;
  /** Turns the vocals of the metal songs on or off in the song menu. */
  onVocalsKey(): void;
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
const STRUM_KEYS: Record<string, Direction> = { ArrowUp: 'up', ArrowDown: 'down' };
const CHORD_KEYS: Record<string, ChordButton> = { KeyD: 'first', KeyF: 'second' };
const PAUSE_KEYS = ['Escape', 'KeyP'];
const MENU_KEY = 'KeyB';
const VOCALS_KEY = 'KeyL';
const LONGEST_BELIEVABLE_DELAY_MS = 150;

export function listenForInput(actions: InputActions) {
  const { onTap, onDrag, onRelease, onLaneKey, onStrumKey, onChordKey } = actions;
  const { onConfirm, onTogglePause, onMenuKey, onVocalsKey, onMove } = actions;
  addEventListener('pointerdown', (event) => {
    if (event.button === 0) onTap(timestampOf(event), positionOf(event), event.pointerId);
  });
  addEventListener('pointermove', (event) => {
    if (event.buttons === 0) return;
    // Browsers report movements once per frame. The steps in between are more exact.
    const steps = event.getCoalescedEvents?.() ?? [];
    for (const step of steps.length > 0 ? steps : [event]) {
      onDrag(timestampOf(step), positionOf(step), event.pointerId);
    }
  });
  addEventListener('pointerup', (event) => {
    onRelease(timestampOf(event), event.pointerId);
    if (event.button === 0) onConfirm(positionOf(event));
  });
  addEventListener('pointercancel', (event) => onRelease(timestampOf(event), event.pointerId));
  addEventListener('keydown', (event) => {
    if (event.code in MOVE_KEYS) onMove(MOVE_KEYS[event.code]);
    if (event.repeat) return;
    if (PAUSE_KEYS.includes(event.code)) onTogglePause();
    if (event.code === MENU_KEY) onMenuKey();
    if (event.code === VOCALS_KEY) onVocalsKey();
    if (event.code in STRUM_KEYS) onStrumKey(timestampOf(event), STRUM_KEYS[event.code]);
    if (event.code in CHORD_KEYS) onChordKey(timestampOf(event), CHORD_KEYS[event.code], true);
    if (event.code in LANE_KEYS) onLaneKey(timestampOf(event), LANE_KEYS[event.code]);
    if (!TAP_KEYS.includes(event.code)) return;
    event.preventDefault();
    onTap(timestampOf(event));
    onConfirm();
  });
  addEventListener('keyup', (event) => {
    if (event.code in CHORD_KEYS) onChordKey(timestampOf(event), CHORD_KEYS[event.code], false);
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
