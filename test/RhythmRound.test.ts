import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RhythmRound } from '../src/rules/RhythmRound.ts';
import { defineSong, phrase } from '../src/song/Song.ts';
import { INTRO_STEPS, endStep, secondsPerStep } from '../src/song/structure.ts';

const TEMPO = 100;
const STEP = secondsPerStep(TEMPO);

function songWith(phraseCount: number) {
  return defineSong({
    title: 'Test',
    tempo: TEMPO,
    chords: 'C',
    melody: ['C5 . . .  . . . .  . . . .  . . . .'],
    phrases: Array(phraseCount).fill(phrase('HO HO HO', 'x... x... x... ....')),
  });
}
const newRound = (phraseCount = 1) => new RhythmRound(songWith(phraseCount), TEMPO);
const afterPhrase = (index: number) => (INTRO_STEPS + (index + 1) * 32 + 1) * STEP;

test('the player answers one bar after Santa', () => {
  const steps = newRound().notes.map((note) => note.step);
  assert.deepEqual(steps, [80, 84, 88]);
});

test('judges a tap by its distance from the note', () => {
  const cases = [
    [0, 'perfect', 100],
    [0.054, 'perfect', 100],
    [-0.056, 'early', 50],
    [0.119, 'late', 50],
  ] as const;
  for (const [offset, accuracy, points] of cases) {
    const round = newRound();
    const [event] = round.tap(round.notes[0].time + offset);
    assert.equal(event.type === 'noteHit' && event.accuracy, accuracy);
    assert.equal(round.score, points);
  }
});

test('a tap picks the closest note and a note can be hit only once', () => {
  const round = newRound();
  round.tap(round.notes[1].time - 0.05);
  assert.deepEqual(
    round.notes.map((note) => note.result),
    ['pending', 'perfect', 'pending'],
  );
  assert.deepEqual(round.tap(round.notes[1].time), [{ type: 'strayTap' }]);
});

test('taps during the intro and the call are free', () => {
  const round = newRound();
  assert.deepEqual(round.tap(10 * STEP), []);
  assert.deepEqual(round.tap((INTRO_STEPS + 4) * STEP), []);
});

test('a missed note breaks the combo', () => {
  const round = newRound();
  round.tap(round.notes[0].time);
  assert.equal(round.combo, 1);
  round.update(round.notes[1].time + 0.121);
  assert.equal(round.notes[1].result, 'missed');
  assert.equal(round.combo, 0);
});

test('a flawless phrase earns a golden ornament', () => {
  const round = newRound();
  round.notes.forEach((note) => round.tap(note.time));
  assert.deepEqual(round.update(afterPhrase(0)), [
    { type: 'ornamentEarned', ornamentIndex: 0, golden: true },
    { type: 'phraseFinished', rating: 'flawless' },
  ]);
  assert.equal(round.score, 3 * 100 + 300);
});

test('rates incomplete phrases', () => {
  const rate = (hits: number, strayTaps: number) => {
    const round = newRound();
    round.notes.slice(0, hits).forEach((note) => round.tap(note.time));
    for (let i = 0; i < strayTaps; i++) round.tap(round.notes[2].time + 2 * STEP);
    return round.update(afterPhrase(0)).at(-1);
  };
  assert.deepEqual(rate(2, 0), { type: 'phraseFinished', rating: 'passed' });
  assert.deepEqual(rate(3, 1), { type: 'phraseFinished', rating: 'passed' });
  assert.deepEqual(rate(2, 1), { type: 'phraseFinished', rating: 'weak' });
  assert.deepEqual(rate(0, 0), { type: 'phraseFinished', rating: 'failed' });
});

test('ten ornaments out of sixteen wins the round', () => {
  const play = (phrasesToHit: number) => {
    const round = newRound(16);
    for (let index = 0; index < 16; index++) {
      const notes = round.notes.filter((note) => note.phraseIndex === index);
      if (index < phrasesToHit) notes.forEach((note) => round.tap(note.time));
      round.update(afterPhrase(index));
    }
    return round.update((endStep(round.song) + 7) * STEP);
  };
  assert.deepEqual(play(10), [{ type: 'roundFinished', won: true }]);
  assert.deepEqual(play(9), [{ type: 'roundFinished', won: false }]);
});

test('the winning limit follows the length of the song', () => {
  assert.equal(newRound(16).ornamentsToWin, 10);
  assert.equal(newRound(5).ornamentsToWin, 4);
  assert.equal(newRound(1).ornamentsToWin, 1);
});
