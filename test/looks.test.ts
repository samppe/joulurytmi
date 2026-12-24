/** The hints must grow from song to song and lead to the final look. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { songs } from '../src/songs/index.ts';
import { metalSongs } from '../src/songs/metal/index.ts';
import { summerSongs } from '../src/songs/summer/index.ts';
import {
  MAIN_HINT_PHRASE,
  METAL,
  METAL_SONG_LOOKS,
  SONG_LOOKS,
  SUMMER_SONG_LOOKS,
  lookDuring,
  type Look,
} from '../src/story/looks.ts';

const GROWING = {
  santaInstrument: ['microphone', 'bass'],
  elfInstrument: ['microphone', 'guitar'],
  snowman: ['christmas', 'sticks', 'spikes', 'metal'],
  drums: ['none', 'basic', 'cymbals', 'full'],
  tree: ['gold', 'chains', 'paint', 'metal'],
  amplifiers: ['none', 'one', 'wall'],
  sky: ['christmas', 'cold', 'metal'],
} as const satisfies Partial<Record<keyof Look, readonly string[]>>;

test('every song has its own look', () => {
  assert.equal(SONG_LOOKS.length, songs.length);
  assert.equal(METAL_SONG_LOOKS.length, metalSongs.length);
  assert.equal(SUMMER_SONG_LOOKS.length, summerSongs.length);
});

test('a hint never disappears', () => {
  const looks = [...SONG_LOOKS.flatMap(({ start, later }) => [start, later]), METAL];
  for (const [property, stages] of Object.entries(GROWING)) {
    const levels = looks.map((look) =>
      (stages as readonly string[]).indexOf(look[property as keyof typeof GROWING]),
    );
    assert.ok(!levels.includes(-1), property);
    assert.deepEqual(levels, levels.toSorted(), property);
  }
});

test('the main hint appears in the middle of the song, or at once on a new try', () => {
  assert.equal(lookDuring(3, MAIN_HINT_PHRASE - 1, false).sunglasses, false);
  assert.equal(lookDuring(3, MAIN_HINT_PHRASE, false).sunglasses, true);
  assert.equal(lookDuring(3, -1, true).sunglasses, true);
});
