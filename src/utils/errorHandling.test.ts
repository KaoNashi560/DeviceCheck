import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMediaError } from './errorHandling';

test('classifyMediaError flags insecure context before specific DOMExceptions', () => {
  const err = new Error('Permission denied');
  err.name = 'NotAllowedError';
  const advice = classifyMediaError(err, 'camera', { isSecureContext: false, isInIframe: false });
  assert.equal(advice.category, 'insecure-context');
  assert.ok(advice.title.includes('HTTPS'));
});

test('classifyMediaError detects iframe policy block', () => {
  const err = new Error('Permissions policy violation');
  err.name = 'NotAllowedError';
  const advice = classifyMediaError(err, 'microphone', { isSecureContext: true, isInIframe: true });
  assert.equal(advice.category, 'iframe-restricted');
});

test('classifyMediaError maps standard WebRTC media exceptions accurately', () => {
  const notFound = Object.assign(new Error('Requested device not found'), { name: 'NotFoundError' });
  assert.equal(classifyMediaError(notFound, 'camera').category, 'not-found');

  const notReadable = Object.assign(new Error('Device in use'), { name: 'NotReadableError' });
  assert.equal(classifyMediaError(notReadable, 'camera').category, 'device-busy');

  const overconstrained = Object.assign(new Error('Constraint not satisfied'), {
    name: 'OverconstrainedError',
  });
  assert.equal(classifyMediaError(overconstrained, 'camera').category, 'overconstrained');

  const screenCancelled = Object.assign(new Error('Permission denied by user cancel'), {
    name: 'NotAllowedError',
  });
  assert.equal(classifyMediaError(screenCancelled, 'screen').category, 'cancelled');
});
