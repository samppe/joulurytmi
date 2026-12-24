/** The best results of the songs and the stars. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { Progress } from '../src/Progress.ts';
import { starsFor } from '../src/rules/stars.ts';
import { catalog } from '../src/songs/catalog.ts';

let stored: Map<string, string>;

function useStorage(localStorage: object) {
  Object.defineProperty(globalThis, 'localStorage', { value: localStorage, configurable: true });
}

beforeEach(() => {
  stored = new Map();
  useStorage({
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => stored.set(key, value),
  });
});

test('the third star needs 95 % of the notes', () => {
  const stars = (hits: number, won = true) =>
    starsFor({ won, hits, notes: Array.from({ length: 100 }) });
  assert.deepEqual(
    [59, 60, 79, 80, 94, 95, 100].map((hits) => stars(hits)),
    [0, 1, 1, 2, 2, 3, 3],
  );
  assert.equal(stars(100, false), 0);
});

test('the best score and stars are remembered on the next visit', () => {
  const progress = new Progress();
  assert.equal(progress.save('A', { score: 500, stars: 1, won: true }), true);
  assert.equal(progress.save('A', { score: 300, stars: 2, won: false }), false);
  assert.deepEqual(new Progress().recordOf('A'), { score: 500, stars: 2, won: true });
});

test('losing does not open the next song', () => {
  const progress = new Progress();
  progress.save('A', { score: 500, stars: 0, won: false });
  assert.equal(progress.countUnlocked(['A', 'B', 'C']), 1);
  progress.save('A', { score: 500, stars: 0, won: true });
  assert.equal(progress.countUnlocked(['A', 'B', 'C']), 2);
  progress.save('C', { score: 500, stars: 0, won: true });
  assert.equal(progress.countUnlocked(['A', 'B', 'C']), 3);
});

test('works with broken or forbidden storage', () => {
  for (const text of ['null', '{', '{"A":null}', '7']) {
    stored.set('joulurytmi.songs', text);
    assert.equal(new Progress().recordOf('A').score, 0);
  }
  useStorage({
    getItem() {
      throw new Error('forbidden');
    },
  });
  const progress = new Progress();
  progress.save('A', { score: 5, stars: 0, won: true });
  assert.equal(progress.recordOf('A').score, 5);
});

test('every song has its own title, because the records are stored by title', () => {
  assert.equal(new Set(catalog.map(({ title }) => title)).size, catalog.length);
});
