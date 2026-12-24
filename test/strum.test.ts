/** The strummed songs: notation, rules and the movements of the thumbs. */
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { StrumRound } from '../src/rules/StrumRound.ts';
import { defineStrumSong, type StrumSectionNotation } from '../src/song/StrumSong.ts';
import { summerSongs } from '../src/songs/summer/index.ts';
import { StrumHands } from '../src/StrumHands.ts';

const section: StrumSectionNotation = {
  bars: 2,
  tempo: 120,
  drums: 'polka',
  harmony: 'Dm C',
  strums: 'D...D.U.D...D...',
  chords: '..11 2222',
};
const define = (changes: Partial<StrumSectionNotation>) =>
  defineStrumSong({ title: 'Test', composer: '', sections: [{ ...section, ...changes }] });
const song = define({});

/** The first bar is the count-in: two seconds at this tempo. */
test('places strums and chords in time', () => {
  assert.deepEqual(
    song.strums.slice(0, 4).map(({ time, direction, chord }) => [time, direction, chord]),
    [
      [2, 'down', null],
      [2.5, 'down', null],
      [2.75, 'up', null],
      [3, 'down', 'first'],
    ],
  );
  assert.deepEqual(song.holds, [
    { start: 3, end: 4, chord: 'first' },
    { start: 4, end: 6, chord: 'second' },
  ]);
});

test('reports mistakes in the notation', () => {
  assert.throws(() => define({ strums: 'X...............' }), /unknown strum "X"/);
  assert.throws(() => define({ strums: 'DU..............' }), /too fast/);
  assert.throws(() => define({ chords: '3333' }), /unknown chord button "3"/);
  assert.throws(() => define({ chords: '11' }), /chords have 8 steps/);
});

test('the right direction at the right time is a hit', () => {
  const round = new StrumRound(song);
  const hit = { type: 'strumHit', direction: 'down', accuracy: 'perfect' };
  assert.deepEqual(round.strum('down', 2.01), [hit]);
  assert.equal(round.strum('up', 2.65)[0].type, 'strumHit');
  assert.equal(round.score, 150);
});

test('bringing the hand back is not a mistake, but scrubbing is', () => {
  const round = new StrumRound(song);
  round.strum('down', 2);
  assert.deepEqual(round.strum('up', 2.2), []);
  assert.equal(round.combo, 1);
  assert.equal(round.strum('down', 2.3)[0].type, 'strayStrum');
  assert.equal(round.combo, 0);
});

test('scrubbing the strings without listening loses the song', () => {
  const round = new StrumRound(summerSongs[0]);
  let time = 0;
  for (let i = 0; time < summerSongs[0].duration; i++) {
    round.strum(i % 2 ? 'up' : 'down', time);
    round.update(time);
    time += 0.09;
  }
  assert.ok(!round.won);
});

test('a note with a chord needs the right button, which may come slightly late', () => {
  const missed = new StrumRound(song);
  assert.deepEqual(missed.strum('down', 3), []);
  assert.deepEqual(missed.update(3.2)[0], { type: 'strumMissed', wasChordWrong: true });

  const late = new StrumRound(song);
  late.strum('down', 3);
  assert.equal(late.hold('first', 3.08)[0].type, 'strumHit');

  const early = new StrumRound(song);
  early.hold('first', 2.8);
  early.hold('second', 2.95);
  assert.equal(early.strum('down', 3)[0].type, 'strumHit');

  const wrong = new StrumRound(song);
  wrong.hold('second', 2.5);
  assert.deepEqual(wrong.strum('down', 3), []);
});

for (const summerSong of summerSongs) {
  test(`${summerSong.title}: perfect playing wins and doing nothing loses`, () => {
    const { title, strums, duration } = summerSong;
    assert.ok(duration > 45 && duration < 100, `${title}: ${duration} s`);
    const round = new StrumRound(summerSong);
    for (const { direction, chord, time } of strums) {
      round.hold(chord, time - 0.05);
      assert.equal(round.strum(direction, time)[0].type, 'strumHit');
      assert.deepEqual(round.update(time), []);
    }
    assert.deepEqual(round.update(duration + 1), [{ type: 'songFinished', won: true }]);
    assert.equal(round.longestCombo, strums.length);

    const events = new StrumRound(summerSong).update(duration / 2);
    assert.deepEqual(events.at(-1), { type: 'songFinished', won: false });
  });
}

const LAYOUT = { width: 240, height: 520, safeTop: 0, safeBottom: 0, isPortrait: true };
let hands: StrumHands;
beforeEach(() => {
  hands = new StrumHands();
});

test('a thumb strums both ways without being lifted', () => {
  hands.touch(1, { x: 180, y: 400 }, LAYOUT);
  const strums = [410, 420, 440, 460, 450, 440, 420, 440, 460].map((y) =>
    hands.move(1, { x: 180, y }, LAYOUT),
  );
  assert.deepEqual(
    strums.filter((strum) => strum),
    ['down', 'up', 'down'],
  );
});

test('strums anywhere except on the chord buttons', () => {
  hands.touch(1, { x: 20, y: 200 }, LAYOUT);
  assert.equal(hands.chord, null);
  assert.equal(hands.move(1, { x: 20, y: 230 }, LAYOUT), 'down');
});

test('two thumbs work at the same time', () => {
  hands.touch(1, { x: 30, y: 470 }, LAYOUT);
  hands.touch(2, { x: 180, y: 440 }, LAYOUT);
  assert.equal(hands.chord, 'first');
  assert.equal(hands.move(1, { x: 80, y: 500 }, LAYOUT), null);
  assert.equal(hands.chord, 'second');
  assert.equal(hands.move(2, { x: 180, y: 470 }, LAYOUT), 'down');
  hands.lift(1);
  assert.equal(hands.chord, null);
});
