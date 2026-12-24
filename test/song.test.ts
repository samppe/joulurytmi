import assert from 'node:assert/strict';
import { test } from 'node:test';
import { glyphFor } from '../src/hud/glyphs.ts';
import { santaPitch } from '../src/song/harmony.ts';
import { defineSong, phrase, type SongNotation } from '../src/song/Song.ts';
import { INTRO_STEPS } from '../src/song/structure.ts';
import { songForRound, songs, tempoForRound } from '../src/songs/index.ts';

const BAR = 'C5 . . .  . . . .  . . . .  . . . .';
const notation = (overrides: Partial<SongNotation> = {}): SongNotation => ({
  title: 'Test',
  tempo: 100,
  chords: 'C Am',
  melody: [BAR],
  phrases: [phrase('Hy-vää jou-lua', 'x... x... x.x. ....')],
  ...overrides,
});

test('reads lyrics and rhythm', () => {
  const [line] = defineSong(notation()).phrases;
  assert.deepEqual(line.words, [
    ['HY', 'VÄÄ'],
    ['JOU', 'LUA'],
  ]);
  assert.deepEqual(line.hits, [0, 4, 8, 10]);
});

test('reads melody and chords', () => {
  const song = defineSong(notation({ melody: ['C5 . . .  F#4 . . .  . . . .  . . Bb4 .'] }));
  assert.deepEqual(song.melody[0], [
    { step: 0, midi: 72 },
    { step: 4, midi: 66 },
    { step: 14, midi: 70 },
  ]);
  assert.deepEqual(song.chords, [
    { root: 0, third: 4 },
    { root: -3, third: 3 },
  ]);
});

test('sings the notes of the current chord', () => {
  const song = defineSong(notation());
  const pitches = [0, 1, 2].map((i) => santaPitch(song, INTRO_STEPS, i));
  assert.deepEqual(pitches, [48, 52, 55]);
  const minor = [0, 1, 2].map((i) => santaPitch(song, INTRO_STEPS + 16, i));
  assert.deepEqual(minor, [45, 48, 52]);
});

const mistakes: [string, Partial<SongNotation>, RegExp][] = [
  ['too few hits', { phrases: [phrase('HO HO', 'x... .... .... ....')] }, /2 syllables but 1 hits/],
  ['a short bar', { phrases: [phrase('HO', 'x... ....')] }, /expected 16 steps, got 8/],
  ['hits too close', { phrases: [phrase('HO HO', 'xx.. .... .... ....')] }, /2 steps apart/],
  ['a strange symbol', { phrases: [phrase('HO', 'o... .... .... ....')] }, /symbol "o"/],
  ['an unknown chord', { chords: 'C H' }, /chords: unknown chord "H"/],
  ['an unknown note', { melody: [BAR.replace('C5', 'X5')] }, /melody bar 1: unknown note "X5"/],
  ['no phrases', { phrases: [] }, /expected 1–16 phrases/],
];
for (const [name, overrides, message] of mistakes) {
  test(`reports ${name}`, () => {
    assert.throws(() => defineSong(notation(overrides)), message);
  });
}

test('errors name the song and the phrase', () => {
  const phrases = [phrase('HO HO', 'x... .... .... ....')];
  assert.throws(() => defineSong(notation({ phrases })), /Song "Test", phrase 1 "HO HO"/);
});

test('rounds go through the playlist and speed up', () => {
  const first = defineSong(notation({ title: 'First' }));
  const second = defineSong(notation({ title: 'Second' }));
  const titles = [1, 2, 3].map((round) => songForRound(round, [first, second]).title);
  assert.deepEqual(titles, ['First', 'Second', 'First']);
  assert.equal(tempoForRound(first, 1), 100);
  assert.equal(tempoForRound(first, 3), 120);
  assert.equal(tempoForRound(first, 50), 146);
});

test('the font can show the lyrics of every song', () => {
  for (const song of songs) {
    for (const character of song.phrases.flatMap((line) => line.syllables).join('')) {
      assert.ok(glyphFor(character), `${song.title}: the font has no "${character}"`);
    }
  }
});
