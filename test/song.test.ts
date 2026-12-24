import assert from 'node:assert/strict';
import { test } from 'node:test';
import { glyphFor } from '../src/hud/glyphs.ts';
import { chordAt, elfPitch, finalChord, santaPitch } from '../src/song/harmony.ts';
import { defineSong, phrase, type SongNotation } from '../src/song/Song.ts';
import { INTRO_STEPS } from '../src/song/structure.ts';
import { songForRound, songs, tempoForRound } from '../src/songs/index.ts';
import { metalSongs } from '../src/songs/metal/index.ts';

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
  assert.deepEqual(line.endsWord, [false, true, false, true]);
  assert.deepEqual(line.hits, [0, 4, 8, 10]);
});

test('reads melody and chords', () => {
  const song = defineSong(notation({ melody: ['C5 . . .  F#4 . . .  . . . .  . . Bb4 .'] }));
  assert.deepEqual(song.melody[0], [
    { step: 0, midi: 72 },
    { step: 4, midi: 66 },
    { step: 14, midi: 70 },
  ]);
  assert.deepEqual(song.chords, [[{ root: 0, third: 4 }], [{ root: -3, third: 3 }]]);
});

test('sings the melody when asked: Santa first, then the elf an octave higher', () => {
  const song = defineSong(
    notation({
      singsMelody: true,
      chords: 'C-G F',
      melody: ['C6 . . .  D6 . . .  E6 . F6 .  G6 . . .', BAR],
      phrases: [phrase('HO HO HO', 'x... x... ..x. ....'), phrase('HO', 'x... .... .... ....')],
    }),
  );
  const call = [0, 4, 10].map((step, i) => santaPitch(song, INTRO_STEPS + step, i));
  assert.deepEqual(call, [60, 62, 65]);
  const response = [0, 4, 10].map((step, i) => elfPitch(song, INTRO_STEPS + 16 + step, i));
  assert.deepEqual(response, [72, 74, 77]);
  assert.equal(santaPitch(song, INTRO_STEPS + 32, 0), 48, 'the next phrase has the next bar');
  assert.equal(santaPitch(song, INTRO_STEPS + 10, 9), 65, 'the rhythm does not change the tune');

  const roots = [0, 7, 8, 16, 24, 32].map((step) => chordAt(song, INTRO_STEPS + step).root);
  assert.deepEqual(roots, [0, 0, -5, 0, -5, 5]);
  assert.equal(finalChord(song).root, 5);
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
  ['a short bar', { phrases: [phrase('HO', 'x... ....')] }, /has 8 steps, not full bars/],
  ['a second bar', { phrases: [phrase('HO', 'x'.padEnd(32, '.'))] }, /exactly one bar/],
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
  const titles = [1, 2].map((round) => songForRound(round, [first, second]).title);
  assert.deepEqual(titles, ['First', 'Second']);
  assert.equal(tempoForRound(first, 1), 100);
  assert.equal(tempoForRound(first, 3), 120);
  assert.equal(tempoForRound(first, 50), 146);
});

test('the font can show the lyrics of every song', () => {
  const lyrics = [
    ...songs.map(({ title, phrases }) => ({ title, lines: phrases })),
    ...metalSongs.map(({ title, vocals }) => ({ title, lines: vocals })),
  ];
  for (const { title, lines } of lyrics) {
    for (const character of lines.flatMap(({ words }) => words.flat()).join('')) {
      assert.ok(glyphFor(character), `${title}: the font has no "${character}"`);
    }
  }
});
