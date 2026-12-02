import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyAudioActivity,
  computeNormalizedRms,
  formatDurationSeconds,
  selectSupportedRecorderMimeType,
  smoothLevel,
} from './audioMath';

test('computeNormalizedRms returns 0 on silence (128 center) and positive on signal', () => {
  const silence = new Uint8Array(64).fill(128);
  assert.equal(computeNormalizedRms(silence), 0);

  const signal = new Uint8Array(64).map((_, idx) => (idx % 2 === 0 ? 192 : 64));
  const rms = computeNormalizedRms(signal);
  assert.ok(rms > 0.5 && rms <= 1);
});

test('classifyAudioActivity categorizes thresholds cleanly', () => {
  assert.equal(classifyAudioActivity(0), 'no-signal');
  assert.equal(classifyAudioActivity(0.03), 'low');
  assert.equal(classifyAudioActivity(0.12), 'detected');
  assert.equal(classifyAudioActivity(0.45), 'strong');
});

test('smoothLevel interpolates smoothly within [0, 1]', () => {
  const rising = smoothLevel(0.1, 0.8);
  assert.ok(rising > 0.1 && rising < 0.8);
  const falling = smoothLevel(0.8, 0.1);
  assert.ok(falling < 0.8 && falling > 0.1);
});

test('selectSupportedRecorderMimeType picks first supported format or null', () => {
  const picked = selectSupportedRecorderMimeType((mime) => mime === 'audio/mp4');
  assert.equal(picked, 'audio/mp4');
  assert.equal(selectSupportedRecorderMimeType(() => false), null);
});

test('formatDurationSeconds formats mm:ss with zero padding', () => {
  assert.equal(formatDurationSeconds(0), '00:00');
  assert.equal(formatDurationSeconds(7), '00:07');
  assert.equal(formatDurationSeconds(65), '01:05');
});
