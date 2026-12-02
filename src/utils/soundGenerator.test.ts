import test from 'node:test';
import assert from 'node:assert/strict';
import { generateChimeWavBytes } from './soundGenerator';

test('generateChimeWavBytes produces valid RIFF/WAVE PCM header and non-zero audio data', () => {
  const bytes = generateChimeWavBytes(44100);
  const header = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  assert.equal(header, 'RIFF');
  assert.equal(wave, 'WAVE');
  assert.ok(bytes.length > 44 + 44100);

  // Confirm samples are not all zero
  let hasNonZeroSample = false;
  for (let i = 44; i < 4000; i += 2) {
    if (bytes[i] !== 0 || bytes[i + 1] !== 0) {
      hasNonZeroSample = true;
      break;
    }
  }
  assert.equal(hasNonZeroSample, true);
});
