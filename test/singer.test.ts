import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { AudioEngine } from '../src/audio/AudioEngine.ts';
import { SANTA_GROWL, SANTA_VOICE, Singer } from '../src/audio/Singer.ts';
import { readSyllable } from '../src/audio/speechSounds.ts';

/** Sings a syllable whose beat is at one second, and tells when its sounds begin. */
function sing(letters: string, { now = 0, endsWord = false, voice = SANTA_VOICE } = {}) {
  const buzzes: number[] = [];
  const noises: number[] = [];
  /** The times when the voice is let out of the mouth. */
  const openings: number[] = [];
  const ignoredParameter = {
    setValueAtTime() {},
    setTargetAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
  const node = {
    connect() {},
    frequency: ignoredParameter,
    detune: ignoredParameter,
    playbackRate: ignoredParameter,
    gain: {
      ...ignoredParameter,
      setTargetAtTime(level: number, time: number) {
        if (level > 0) openings.push(time);
      },
    },
  };
  const context = {
    sampleRate: 100,
    createBuffer: (_channels: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    }),
    createBufferSource: () => ({ ...node, start: (time: number) => buzzes.push(time), stop() {} }),
  };
  const engine = {
    context,
    now,
    gain: () => node,
    outputGain: () => node,
    filter: () => node,
    distortion: () => node,
    oscillator(time: number) {
      buzzes.push(time);
      return node;
    },
    noise: (time: number) => noises.push(time),
  };
  const singer = new Singer(engine as unknown as AudioEngine);
  singer.sing({ time: 1, letters, midi: 50, duration: 0.4, endsWord }, voice);
  return { start: Math.min(...buzzes), noises, vowelStart: Math.min(...openings) };
}

test('reads a syllable as consonants, vowels and consonants', () => {
  const { opening, firstVowel, lastVowel, closing } = readSyllable('KUOR');
  assert.equal(opening.length, 1);
  assert.ok(opening[0].pop);
  assert.notEqual(firstVowel, lastVowel);
  assert.equal(closing.length, 1);
  assert.ok(closing[0].isTrill);
});

test('the singers know every letter', () => {
  for (const consonant of 'BCDFGHJKLMNPQRSTVWXZ') {
    assert.ok(readSyllable(`${consonant}A`).opening.length > 0, consonant);
  }
  for (const vowel of 'AEIOUYÅÄÖ') {
    const { opening, closing } = readSyllable(`K${vowel}K`);
    assert.deepEqual([opening.length, closing.length], [1, 1], vowel);
  }
});

test('the vowel lands on the beat and the consonants come before it', () => {
  for (const letters of ['A', 'SA', 'TA']) {
    const { start, vowelStart } = sing(letters);
    assert.ok(Math.abs(vowelStart - 1) < 0.01, `${letters}: ${vowelStart}`);
    assert.ok(start <= vowelStart, letters);
  }
  assert.ok(sing('SA').noises[0] < 0.95);
});

test('a growl is as punctual as a clean voice', () => {
  assert.deepEqual(sing('SAT', { voice: SANTA_GROWL }), sing('SAT'));
});

test('a syllable that comes without warning starts right away', () => {
  const { start, noises, vowelStart } = sing('SA', { now: 1 });
  assert.equal(start, 1);
  assert.equal(noises[0], 1);
  assert.ok(vowelStart > 1 && vowelStart < 1.1);
});

test('the last consonant pops open only at the end of a word', () => {
  assert.equal(sing('AT').noises.length, 0);
  const [pop] = sing('AT', { endsWord: true }).noises;
  assert.ok(Math.abs(pop - 1.4) < 0.001, `${pop}`);
});
