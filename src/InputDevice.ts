/**
 * Finds out whether the game is played by touch or with a keyboard, so that the instructions fit.
 * The first guess comes from the main pointing device: a finger means a phone or a tablet. After
 * that the player's latest touch or key press decides, which suits laptops with a touch screen and
 * tablets with a keyboard.
 */
export type InputDevice = 'touch' | 'keyboard';

export interface InputDeviceDetector {
  readonly current: InputDevice;
}

/** Leaves out keys that phones have too, such as the volume. */
const KEYBOARD_KEYS = /^(Arrow|Key|Space|Enter|Escape)/;

export function detectInputDevice(): InputDeviceDetector {
  const detector: { current: InputDevice } = {
    current: matchMedia('(pointer: coarse)').matches ? 'touch' : 'keyboard',
  };
  addEventListener('pointerdown', ({ pointerType }) => {
    // Somebody with a mouse has a keyboard as well.
    detector.current = pointerType === 'mouse' ? 'keyboard' : 'touch';
  });
  addEventListener('keydown', ({ code }) => {
    if (KEYBOARD_KEYS.test(code)) detector.current = 'keyboard';
  });
  return detector;
}
