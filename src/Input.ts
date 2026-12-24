/** Turns touches, clicks and key presses into the two actions of the game. */

export interface InputActions {
  /** Hits a note. Fired as early as possible, with the performance.now() time of the touch. */
  onTap(timestamp: number): void;
  /** Starts or continues the game. Browsers allow sound to start only from these events. */
  onConfirm(): void;
}

const KEYS = ['Space', 'Enter'];
const LONGEST_BELIEVABLE_DELAY_MS = 150;

export function listenForInput({ onTap, onConfirm }: InputActions) {
  addEventListener('pointerdown', (event) => {
    if (event.button === 0) onTap(timestampOf(event));
  });
  addEventListener('pointerup', (event) => {
    if (event.button === 0) onConfirm();
  });
  addEventListener('keydown', (event) => {
    if (event.repeat || !KEYS.includes(event.code)) return;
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

function preventBrowserGestures() {
  addEventListener('contextmenu', (event) => event.preventDefault());
  addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });
}
