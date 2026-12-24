/** Choosing between the instructions for touch and for the keyboard. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { detectInputDevice } from '../src/InputDevice.ts';

function start(hasCoarsePointer: boolean) {
  const listeners = new Map<string, (event: object) => void>();
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: hasCoarsePointer }),
    addEventListener: (type: string, listener: (event: object) => void) =>
      listeners.set(type, listener),
  });
  const detector = detectInputDevice();
  return {
    detector,
    press: (code: string) => listeners.get('keydown')!({ code }),
    point: (pointerType: string) => listeners.get('pointerdown')!({ pointerType }),
  };
}

test('guesses the device before anything is pressed', () => {
  assert.equal(start(true).detector.current, 'touch');
  assert.equal(start(false).detector.current, 'keyboard');
});

test('follows what the player really uses', () => {
  const { detector, press, point } = start(false);
  point('mouse');
  assert.equal(detector.current, 'keyboard');
  point('touch');
  assert.equal(detector.current, 'touch');
  press('AudioVolumeUp');
  assert.equal(detector.current, 'touch');
  press('Space');
  assert.equal(detector.current, 'keyboard');
});
