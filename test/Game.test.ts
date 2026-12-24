/** Pausing and continuing, especially when the system interrupts the sound. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Game } from '../src/Game.ts';

/** Imitates a browser's AudioContext, including its bad habits when headphones are removed. */
class FakeAudioContext {
  static all: FakeAudioContext[] = [];
  static get latest() {
    return FakeAudioContext.all.at(-1)!;
  }
  state = 'suspended';
  sampleRate = 100;
  destination = fakeNode();
  onstatechange: (() => void) | null = null;
  /** The device is gone: the context never starts again, even if asked. */
  isBroken = false;
  /** The context claims to be running but its clock stands still. */
  isStuck = false;
  private time = 0;

  constructor() {
    FakeAudioContext.all.push(this);
  }
  get currentTime() {
    return this.time;
  }
  advance(seconds: number) {
    if (this.state === 'running' && !this.isStuck) this.time += seconds;
  }
  setState(state: string) {
    if (state === this.state) return;
    this.state = state;
    this.onstatechange?.();
  }
  resume() {
    if (this.isBroken) return new Promise<void>(() => {});
    this.setState('running');
    return Promise.resolve();
  }
  suspend() {
    if (this.state === 'running') this.setState('suspended');
    return Promise.resolve();
  }
  close() {
    this.setState('closed');
    return Promise.resolve();
  }
  createGain = fakeNode;
  createOscillator = fakeNode;
  createBufferSource = fakeNode;
  createBiquadFilter = fakeNode;
  createConvolver = fakeNode;
  createDynamicsCompressor = fakeNode;
  createBuffer = (_channels: number, length: number) => ({
    getChannelData: () => new Float32Array(length),
  });
}

/** Accepts every property and method call. */
function fakeNode(): object {
  const target = () => undefined;
  return new Proxy(target, {
    get: (_target, key) => (key === Symbol.toPrimitive ? () => 0 : fakeNode()),
    apply: () => undefined,
    set: () => true,
  });
}

let milliseconds = 0;
let game: Game;

const layout = { width: 240, height: 520, safeTop: 20, safeBottom: 0, isPortrait: true };
const viewport = { layout, toPixels: (position: object) => position };
const PAUSE_BUTTON = { x: 228, y: 30 };
const MIDDLE = { x: 120, y: 260 };

beforeEach(() => {
  milliseconds = 1000;
  performance.now = () => milliseconds;
  FakeAudioContext.all = [];
  Object.assign(globalThis, { AudioContext: FakeAudioContext, document: { hidden: false } });
  const ignoreEverything = new Proxy({}, { get: () => () => undefined }) as never;
  game = new Game(ignoreEverything, ignoreEverything, viewport as never, ignoreEverything);
});

function play(seconds: number) {
  for (let frame = 0; frame < seconds * 60; frame++) {
    milliseconds += 1000 / 60;
    for (const context of FakeAudioContext.all) context.advance(1 / 60);
    game.frame();
  }
}

async function confirm() {
  game.confirm();
  await new Promise((resolve) => setImmediate(resolve));
}

/** Playing goes on from where it was, at the normal speed. */
async function assertContinues() {
  const pausedAt = game.view.step;
  await confirm();
  assert.equal(game.view.state, 'playing');
  play(1);
  const stepsPerSecond = 6.4;
  const advanced = game.view.step - pausedAt;
  assert.ok(advanced > 0.6 * stepsPerSecond && advanced < 1.1 * stepsPerSecond, `${advanced}`);
}

test('continues after a pause', async () => {
  await confirm();
  play(12);
  game.pause();
  play(5);
  await assertContinues();
});

test('the song stands still when the system restarts the sound during a pause', async () => {
  await confirm();
  play(12);
  FakeAudioContext.latest.setState('interrupted');
  assert.equal(game.view.state, 'paused');
  FakeAudioContext.latest.setState('running');
  play(5);
  await assertContinues();
});

test('continues when the interrupted sound cannot be restarted', async () => {
  await confirm();
  play(12);
  FakeAudioContext.latest.isBroken = true;
  FakeAudioContext.latest.setState('interrupted');
  await assertContinues();
});

test('pauses and continues when the audio clock gets stuck', async () => {
  await confirm();
  play(12);
  FakeAudioContext.latest.isStuck = true;
  play(2);
  assert.equal(game.view.state, 'paused');
  await assertContinues();
});

test('starts the next round even if the sound broke on the result screen', async () => {
  await confirm();
  play(100);
  assert.equal(game.view.state, 'result');
  FakeAudioContext.latest.isBroken = true;
  FakeAudioContext.latest.setState('interrupted');
  await confirm();
  assert.equal(game.view.state, 'playing');
});

test('the pause button pauses without counting as a tap', async () => {
  await confirm();
  play(12.6);
  const { round } = game.view;
  game.tap(milliseconds, PAUSE_BUTTON);
  assert.ok(round!.notes.every((note) => note.result === 'pending'));
  assert.equal(game.view.state, 'playing');
  game.confirm(PAUSE_BUTTON);
  assert.equal(game.view.state, 'paused');
  await assertContinues();
});

test('lifting the finger elsewhere does not pause', async () => {
  await confirm();
  play(12);
  game.tap(milliseconds, MIDDLE);
  game.confirm(MIDDLE);
  assert.equal(game.view.state, 'playing');
});

test('the pause key pauses and continues, but does nothing on the title screen', async () => {
  game.togglePause();
  assert.equal(game.view.state, 'title');
  await confirm();
  play(5);
  game.togglePause();
  assert.equal(game.view.state, 'paused');
  game.togglePause();
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(game.view.state, 'playing');
});
