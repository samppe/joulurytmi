/** The two-button songs and their rules. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { vocalLineAt, wrapWords } from '../src/hud/Lyrics.ts';
import { MetalRound } from '../src/rules/MetalRound.ts';
import { beatAt } from '../src/song/BandSong.ts';
import { defineMetalSong, type SectionNotation } from '../src/song/MetalSong.ts';
import { both, elf, rest, santa } from '../src/song/vocals.ts';
import { metalSongs } from '../src/songs/metal/index.ts';
import { summerSongs } from '../src/songs/summer/index.ts';

const section: SectionNotation = {
  bars: 2,
  tempo: 120,
  drums: 'rock',
  riff: 'E2:4 e2:2 -:2 G2:8',
  buttons: 'L...R...B.......',
};
const define = (changes: Partial<SectionNotation>) =>
  defineMetalSong({ title: 'Test', composer: '', sections: [{ ...section, ...changes }] });
const song = define({});

/** The first bar is the count-in: two seconds at this tempo. */
test('places buttons and guitars in time', () => {
  assert.deepEqual(
    song.buttons.slice(0, 4).map(({ time, lane }) => [time, lane]),
    [
      [2, 'left'],
      [2.5, 'right'],
      [3, 'left'],
      [3, 'right'],
    ],
  );
  assert.equal(song.buttons.length, 8);
  assert.deepEqual(song.riff.slice(0, 3), [
    { time: 2, duration: 0.5, midi: 40, isMuted: false },
    { time: 2.5, duration: 0.25, midi: 40, isMuted: true },
    { time: 3, duration: 1, midi: 43, isMuted: false },
  ]);
  assert.equal(beatAt(song, 2.25), 4.5);
});

test('drums never hit in the middle of a triplet, which would sound out of time', () => {
  for (const { title, lead, drums, stepTimes } of [...metalSongs, ...summerSongs]) {
    for (const { time } of lead) {
      const step = stepTimes.findLastIndex((stepTime) => stepTime <= time + 1e-6);
      if (time - stepTimes[step] < 0.001) continue;
      const stepSeconds = stepTimes[step + 1] - stepTimes[step];
      const closest = Math.min(...drums.map((drum) => Math.abs(drum.time - time)));
      assert.ok(closest > stepSeconds / 2, `${title} at ${time.toFixed(2)} s`);
    }
  }
});

test('a triplet divides two steps into three notes', () => {
  const { lead } = define({ lead: 'E5:2/3 F5:2/3 G5:2/3 A5:14' });
  const times = lead.slice(0, 4).map(({ time }) => time.toFixed(3));
  assert.deepEqual(times, ['2.000', '2.083', '2.167', '2.250']);
  assert.equal(lead.length, 8);
});

test('the tempo can change during a section', () => {
  const { stepTimes } = define({ tempo: [100, 200] });
  const first = stepTimes[17] - stepTimes[16];
  const last = stepTimes.at(-1)! - stepTimes.at(-2)!;
  assert.ok(last < first * 0.55);
});

test('reports mistakes in the notation', () => {
  assert.throws(() => define({ buttons: 'L..' }), /section 1: buttons have 3 steps/);
  assert.throws(() => define({ buttons: 'X...............' }), /unknown button "X"/);
  assert.throws(() => define({ buttons: 'LL..............' }), /left button is too fast/);
  assert.throws(() => define({ riff: 'E2:3' }), /3 steps/);
  assert.throws(() => define({ riff: 'E2' }), /no length/);
});

const HALVES = 'x... .... x... ....';
const { vocals } = define({
  bars: 4,
  riff: 'E2:8 G2:8',
  lead: 'E5:8 B4:8',
  vocals: [santa('HEI VAAN', HALVES), rest(1), elf('HEI VAAN', HALVES), both('HEI-PÄ', HALVES)],
});

test('places the words in time, one line after another', () => {
  assert.deepEqual(
    vocals.map(({ singers, notes }) => [singers.join(), ...notes.map(({ time }) => time)]),
    [
      ['santa', 2, 3],
      ['elf', 6, 7],
      ['santa,elf', 8, 9],
    ],
  );
  const [{ start, end, notes }] = vocals;
  assert.equal(start, 2);
  assert.ok(end > 3.8 && end < 4, 'the last syllable lasts almost until the next line');
  assert.deepEqual(
    notes.map(({ letters, endsWord }) => [letters, endsWord]),
    [
      ['HEI', true],
      ['VAAN', true],
    ],
  );
  assert.deepEqual(
    vocals[2].notes.map(({ endsWord }) => endsWord),
    [false, true],
  );
});

test('Santa follows the riff, and the elf the lead guitar in a comfortable octave', () => {
  const pitches = vocals[0].notes.map(({ midi }) => [midi.santa, midi.elf]);
  assert.deepEqual(pitches, [
    [40, 64],
    [43, 59],
  ]);
  const [withoutLead] = define({ vocals: [elf('HEI', 'x'.padEnd(16, '.'))] }).vocals;
  assert.equal(withoutLead.notes[0].midi.elf, 40 + 24);
});

test('reports mistakes in the words', () => {
  const sing = (lyrics: string, rhythm: string) => () =>
    define({ vocals: [santa(lyrics, rhythm)] });
  assert.throws(sing('HEI', HALVES), /section 1: "HEI" has 1 syllables but 2 hits/);
  assert.throws(sing('HEI', 'x'.padEnd(48, '.')), /section 1: there is no room for "HEI"/);
});

test('a line is shown slightly before it is sung, but not before the previous one is over', () => {
  const [first, second, third] = vocals;
  const shownAt = (time: number) => vocalLineAt(vocals, time);
  assert.equal(shownAt(1), undefined);
  assert.equal(shownAt(1.5), first);
  assert.equal(shownAt(first.end + 0.2), first);
  assert.equal(shownAt(5), undefined);
  assert.equal(shownAt(second.end - 0.1), second);
  assert.equal(shownAt(second.end + 0.01), third);
  assert.equal(shownAt(third.end + 1), undefined);
});

const phone = { width: 240, height: 520, safeTop: 0, safeBottom: 0, isPortrait: true };

test('long lines are divided into rows of about the same length', () => {
  const rowsOf = (text: string) => {
    const words = text.split(' ').map((word) => [word]);
    return wrapWords(words, phone).map((row) => row.join(' '));
  };
  assert.deepEqual(rowsOf('HILJAA NYT, HILJAA NYT'), ['HILJAA NYT,', 'HILJAA NYT']);
  assert.deepEqual(rowsOf('HYVÄÄ JOULUA'), ['HYVÄÄ JOULUA']);
  assert.deepEqual(rowsOf('JOULUPUKKI'), ['JOULUPUKKI']);
});

test('the words of the songs can be sung and read', () => {
  for (const metalSong of metalSongs) {
    for (const { words, notes, end } of metalSong.vocals) {
      const text = `${metalSong.title}: ${words.map((word) => word.join('')).join(' ')}`;
      assert.ok(wrapWords(words, phone).length <= 2, `${text} needs too many rows`);
      assert.ok(Math.min(...notes.map(({ duration }) => duration)) > 0.12, `${text} is too fast`);
      assert.ok(end < metalSong.duration, `${text} is cut off`);
    }
  }
});

test('the songs are fast and of a reasonable length', () => {
  for (const { title, buttons, duration } of metalSongs) {
    assert.ok(duration > 45 && duration < 90, `${title}: ${duration} s`);
    const notesPerSecond = buttons.length / duration;
    assert.ok(notesPerSecond > 2.5 && notesPerSecond < 6, `${title}: ${notesPerSecond}`);
  }
});

test('the right button at the right time is a hit', () => {
  const round = new MetalRound(song);
  assert.deepEqual(round.press('left', 2.01), [
    { type: 'laneHit', lane: 'left', accuracy: 'perfect' },
  ]);
  assert.deepEqual(round.press('right', 2.43), [
    { type: 'laneHit', lane: 'right', accuracy: 'early' },
  ]);
  assert.equal(round.score, 150);
  assert.equal(round.combo, 2);
});

test('the wrong button breaks the combo', () => {
  const round = new MetalRound(song);
  round.press('left', 2);
  assert.equal(round.press('left', 2.5)[0].type, 'strayPress');
  assert.equal(round.combo, 0);
  assert.equal(round.press('right', 2.5)[0].type, 'laneHit');
});

test('pressing before the first note is free', () => {
  assert.deepEqual(new MetalRound(song).press('left', 1), []);
});

test('a long combo multiplies the points', () => {
  const round = new MetalRound(metalSongs[0]);
  for (const { lane, time } of round.notes.slice(0, 11)) round.press(lane, time);
  assert.equal(round.multiplier, 2);
  assert.equal(round.score, 10 * 100 + 200);
});

for (const metalSong of metalSongs) {
  test(`${metalSong.title}: perfect playing wins and doing nothing loses`, () => {
    const perfect = new MetalRound(metalSong);
    for (const { lane, time } of perfect.notes) {
      perfect.press(lane, time);
      assert.deepEqual(perfect.update(time), []);
    }
    assert.deepEqual(perfect.update(metalSong.duration + 1), [{ type: 'songFinished', won: true }]);
    assert.equal(perfect.longestCombo, perfect.notes.length);

    const idle = new MetalRound(metalSong);
    const events = idle.update(metalSong.duration / 2);
    assert.deepEqual(events.at(-1), { type: 'songFinished', won: false });
  });
}
