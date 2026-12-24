/** Moving between songs, and pausing, especially when the system interrupts the sound. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Game } from '../src/Game.ts';
import { Progress } from '../src/Progress.ts';
import { Settings } from '../src/Settings.ts';
import { catalog } from '../src/songs/catalog.ts';
import { metalSongs } from '../src/songs/metal/index.ts';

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
  createWaveShaper = fakeNode;
  createDelay = fakeNode;
  createStereoPanner = fakeNode;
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
let progress: Progress;
let settings: Settings;

const layout = { width: 240, height: 520, safeTop: 20, safeBottom: 0, isPortrait: true };
const viewport = { layout, toPixels: (position: object) => position };
const PAUSE_BUTTON = { x: 228, y: 30 };
const MIDDLE = { x: 120, y: 260 };

beforeEach(() => {
  milliseconds = 1000;
  performance.now = () => milliseconds;
  FakeAudioContext.all = [];
  const stored = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  };
  Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true });
  progress = new Progress();
  settings = new Settings();
  Object.assign(globalThis, { AudioContext: FakeAudioContext, document: { hidden: false } });
  game = createGame(1);
});

const ignoreEverything = new Proxy({}, { get: () => () => undefined }) as never;

function createGame(firstRound?: number, stage = ignoreEverything) {
  return new Game(stage, ignoreEverything, viewport as never, progress, settings, firstRound);
}

function play(seconds: number) {
  for (let frame = 0; frame < seconds * 60; frame++) playFrame();
}

function playFrame() {
  milliseconds += 1000 / 60;
  for (const context of FakeAudioContext.all) context.advance(1 / 60);
  game.frame();
}

/** Taps every note at the right time until the song ends. */
function playSongPerfectly() {
  const tapped = new Set();
  while (game.view.state === 'playing') {
    playFrame();
    const { round, step } = game.view;
    for (const note of round!.notes) {
      if (step < note.step || tapped.has(note)) continue;
      tapped.add(note);
      game.tap(milliseconds, MIDDLE);
    }
  }
  // The result screen ignores taps at first.
  play(3);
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

test('a key leads from a pause to the menu, but does nothing during a song', async () => {
  await confirm();
  play(5);
  game.returnToMenu();
  assert.equal(game.view.state, 'playing');
  game.pause();
  game.returnToMenu();
  assert.equal(game.view.state, 'menu');
});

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

test('a lost song is played again, and every song has its own score', async () => {
  await confirm();
  playSongPerfectly();
  assert.ok(game.view.round!.won);
  const scoreOfFirstSong = game.view.round!.score;
  assert.deepEqual(game.view.result, { stars: 3, highScore: scoreOfFirstSong, isNewRecord: true });

  await confirm();
  assert.equal(game.view.roundNumber, 2);
  play(20);
  game.tap(milliseconds, MIDDLE);
  play(100);
  assert.equal(game.view.state, 'result');
  assert.ok(!game.view.round!.won);

  await confirm();
  assert.equal(game.view.roundNumber, 2);
  assert.equal(game.view.round!.score, 0);
  assert.equal(progress.recordOf(catalog[0].title).score, scoreOfFirstSong);
});

test('winning the last sung song leads through the transformation to the two buttons', async () => {
  game = createGame(5);
  await confirm();
  assert.ok(game.view.isLastOfChapter);
  playSongPerfectly();
  await confirm();
  assert.equal(game.view.state, 'transformation');
  await confirm();
  assert.equal(game.view.state, 'transformation', 'a tap does not skip it');
  play(9);
  assert.equal(game.view.state, 'finale');
  await confirm();
  assert.equal(game.view.state, 'playing');
  assert.equal(game.view.metal!.songNumber, 1);
});

const LEFT_THUMB = { x: 40, y: 480 };
const RIGHT_THUMB = { x: 200, y: 480 };

/** Presses the buttons of a metal song at the right time until it ends. */
function playMetalSongPerfectly() {
  const pressed = new Set();
  while (game.view.state === 'playing') {
    playFrame();
    const { round, time } = game.view.metal!;
    for (const note of round.notes) {
      if (note.time > time) break;
      if (pressed.has(note)) continue;
      pressed.add(note);
      game.tap(milliseconds, note.lane === 'left' ? LEFT_THUMB : RIGHT_THUMB);
    }
  }
  play(3);
}

test('the last two-button song leads through the midsummer transformation', async () => {
  game = createGame(6 + metalSongs.length);
  await confirm();
  playMetalSongPerfectly();
  const { round } = game.view.metal!;
  assert.ok(round.won);
  assert.equal(round.hits, round.notes.length);
  await confirm();
  assert.equal(game.view.state, 'transformation');
  assert.equal(game.view.transformation!.name, 'midsummer');
  assert.equal(game.view.metal, null);
  play(5);
  game.pause();
  const pausedAt = game.view.transformationTime!;
  play(3);
  assert.equal(game.view.transformationTime, pausedAt);
  await confirm();
  play(12);
  assert.equal(game.view.state, 'finale');
  await confirm();
  assert.equal(game.view.state, 'tutorial');
  play(2);
  await confirm();
  assert.equal(game.view.state, 'playing');
  assert.equal(game.view.strum!.songNumber, 1);
});

/** One thumb holds the chords and the other one swipes, both with touches. */
function playStrumSongPerfectly() {
  const played = new Set();
  let heldChord: string | null = null;
  game.tap(milliseconds, { x: 180, y: 440 }, 2);
  let y = 440;
  const moveTo = (nextY: number) => {
    y = nextY;
    game.drag(milliseconds, { x: 180, y }, 2);
  };
  while (game.view.state === 'playing') {
    playFrame();
    const { round, time } = game.view.strum!;
    const chord = round.song.holds.find(({ start, end }) => start <= time && end > time)?.chord;
    if ((chord ?? null) !== heldChord) {
      game.release(milliseconds, 1);
      heldChord = chord ?? null;
      if (chord) game.tap(milliseconds, { x: chord === 'first' ? 30 : 85, y: 470 }, 1);
    }
    for (const note of round.notes) {
      if (note.time > time) break;
      if (played.has(note)) continue;
      played.add(note);
      const isDown = note.direction === 'down';
      // The hand returns first, unless it is already on the right side.
      if (isDown && y > 440) moveTo(440);
      if (!isDown && y < 470) moveTo(470);
      moveTo(isDown ? 470 : 440);
    }
  }
  play(3);
}

test('the strummed song is won with two thumbs, and the ending leads to the title', async () => {
  game = createGame(13);
  await confirm();
  assert.equal(game.view.state, 'tutorial');
  await confirm();
  assert.equal(game.view.state, 'tutorial', 'a late tap does not skip it');
  play(2);
  // Trying the strings does not start the song, but a tap does.
  const lift = { x: 100, y: 250 };
  game.tap(milliseconds, { x: 100, y: 200 });
  game.drag(milliseconds, lift);
  game.release(milliseconds);
  game.confirm(lift);
  assert.equal(game.view.state, 'tutorial');
  game.tap(milliseconds, lift);
  game.release(milliseconds);
  game.confirm(lift);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(game.view.state, 'playing');
  playStrumSongPerfectly();
  const { round } = game.view.strum!;
  assert.ok(round.won);
  assert.equal(round.hits, round.notes.length);
  await confirm();
  assert.equal(game.view.state, 'ending');
  assert.deepEqual(game.view.ending, { stars: 3, maxStars: catalog.length * 3 });
  await confirm();
  assert.equal(game.view.state, 'ending', 'a late tap does not skip it');
  play(3);
  await confirm();
  assert.equal(game.view.state, 'title');
  assert.equal(game.view.strum, null);
});

test('the pages of the menu open when their first song is open', async () => {
  const metalTab = { x: 120, y: 60 };
  game = createGame();
  await confirm();
  game.confirm(metalTab);
  assert.equal(game.view.menu!.selectedIndex, 0);
  win(4);
  game.confirm(metalTab);
  assert.equal(game.view.state, 'menu');
  assert.equal(game.view.menu!.selectedIndex, 5);
});

const win = (index: number) =>
  progress.save(catalog[index].title, { score: 100, stars: 1, won: true });
const isUnlocked = () => game.view.menu!.songs.map((song) => song.isUnlocked);

test('the menu opens songs up to the first one that has not been won', async () => {
  game = createGame();
  await confirm();
  assert.equal(game.view.state, 'menu');
  assert.deepEqual(isUnlocked().slice(0, 3), [true, false, false]);
  win(0);
  win(1);
  assert.deepEqual(isUnlocked().slice(0, 4), [true, true, true, false]);

  game.moveSelection(99);
  await confirm();
  assert.equal(game.view.state, 'playing');
  assert.equal(game.view.roundNumber, 3);
});

test('only open songs can be chosen by touching', async () => {
  game = createGame();
  await confirm();
  game.confirm({ x: 120, y: 20 + 56 + 40 * 3 + 10 });
  assert.equal(game.view.state, 'menu');
  game.confirm({ x: 120, y: 20 + 56 + 10 });
  assert.equal(game.view.state, 'loading');
});

test('the first two-button song begins with the transformation until it has been played', async () => {
  const lastSungSong = catalog.findLastIndex((song) => song.chapter === 'christmas');
  win(lastSungSong);
  game = createGame();
  await confirm();
  await confirm();
  assert.equal(game.view.state, 'transformation');

  win(lastSungSong + 1);
  game = createGame();
  await confirm();
  game.moveSelection(-1);
  await confirm();
  assert.equal(game.view.metal!.songNumber, 1);
});

test('the menu button leaves a paused song without saving it', async () => {
  const menuButton = { x: 120, y: 500 };
  await confirm();
  play(12);
  game.confirm(menuButton);
  assert.equal(game.view.state, 'playing');
  game.pause();
  game.confirm(menuButton);
  assert.equal(game.view.state, 'menu');
  assert.equal(game.view.round, null);
  assert.equal(progress.recordOf(catalog[0].title).score, 0);
});

test('a lost two-button song is played again', async () => {
  game = createGame(8);
  await confirm();
  play(40);
  assert.equal(game.view.state, 'result');
  assert.ok(!game.view.metal!.round.won);
  await confirm();
  assert.equal(game.view.state, 'playing');
  assert.equal(game.view.metal!.songNumber, 2);
});

test('a two-button song continues slightly earlier after a pause', async () => {
  game = createGame(7);
  await confirm();
  play(4);
  game.pause();
  const pausedAt = game.view.metal!.time;
  await confirm();
  play(0.5);
  assert.ok(game.view.metal!.time < pausedAt);
  play(2);
  assert.ok(game.view.metal!.time > pausedAt);
});

test('the mouths of the band follow the words', async () => {
  const sung: string[] = [];
  const stage = new Proxy(
    { openMouth: (name: string) => sung.push(name) },
    { get: (methods, key) => Reflect.get(methods, key) ?? (() => undefined) },
  );
  settings.toggleMetalVocals();
  game = createGame(7, stage as never);
  await confirm();
  playMetalSongPerfectly();
  const { vocals } = metalSongs[0];
  assert.deepEqual(
    sung,
    vocals.flatMap(({ singers, notes }) => notes.flatMap(() => singers)),
  );
});

test('the vocals of the metal songs are off until they are turned on in the menu', async () => {
  const vocalsSwitch = { x: 120, y: 20 + 56 + 40 * 5 + 10 };
  game = createGame(7);
  await confirm();
  assert.equal(game.view.metal!.round.song.vocals.length, 0);

  game = createGame();
  await confirm();
  game.toggleVocals();
  assert.ok(!settings.hasMetalVocals, 'the first page has no switch');
  win(4);
  win(5);
  game.moveSelection(99);
  game.confirm(vocalsSwitch);
  assert.equal(game.view.state, 'menu');
  assert.ok(game.view.menu!.hasMetalVocals);
  assert.ok(new Settings().hasMetalVocals, 'the choice is remembered');
  await confirm();
  assert.ok(game.view.metal!.round.song.vocals.length > 0);

  game.pause();
  game.returnToMenu();
  game.toggleVocals();
  assert.ok(!game.view.menu!.hasMetalVocals);
});

test('the transformation can be paused', async () => {
  game = createGame(6);
  await confirm();
  play(3);
  game.pause();
  const pausedAt = game.view.transformationTime!;
  play(5);
  assert.equal(game.view.state, 'paused');
  assert.equal(game.view.transformationTime, pausedAt);
  await confirm();
  play(1);
  assert.equal(game.view.state, 'transformation');
  const advanced = game.view.transformationTime! - pausedAt;
  assert.ok(advanced > 0.6 && advanced < 1.1, `${advanced}`);
});
