import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateReadiness,
  formatReadinessReportText,
  getCameraSummaryLabel,
  getSpeakerSummaryLabel,
} from './readiness';
import type {
  CameraTestResult,
  MicrophoneTestResult,
  ScreenShareTestResult,
  SpeakerTestResult,
} from '../types/diagnostics';

function makeIdleCamera(): CameraTestResult {
  return {
    status: 'idle',
    permissionGranted: false,
    previewLoaded: false,
    hasNonZeroDimensions: false,
    userConfirmed: null,
    settings: null,
    error: null,
    lastUpdatedAt: null,
  };
}

function makeIdleMic(): MicrophoneTestResult {
  return {
    status: 'idle',
    permissionGranted: false,
    streamActive: false,
    signalObserved: false,
    peakLevel: 0,
    activityLevel: 'no-signal',
    recordingSupported: true,
    hasRecording: false,
    playbackConfirmed: null,
    settings: null,
    error: null,
    lastUpdatedAt: null,
  };
}

function makeIdleSpeaker(): SpeakerTestResult {
  return {
    status: 'idle',
    soundPlayed: false,
    userConfirmed: null,
    outputSelectionSupported: false,
    outputDeviceLabel: 'System default output',
    volume: 0.7,
    error: null,
    lastUpdatedAt: null,
  };
}

function makeIdleScreen(): ScreenShareTestResult {
  return {
    status: 'idle',
    captureSupported: true,
    previewDisplayed: false,
    userConfirmed: null,
    error: null,
    lastUpdatedAt: null,
  };
}

test('evaluateReadiness returns incomplete when no tests have run', () => {
  const summary = evaluateReadiness(
    makeIdleCamera(),
    makeIdleMic(),
    makeIdleSpeaker(),
    makeIdleScreen(),
    new Date('2026-12-02T10:00:00Z'),
  );
  assert.equal(summary.overallLevel, 'incomplete');
  assert.equal(summary.essentialCompletedCount, 0);
  assert.equal(summary.essentialTotalCount, 3);
});

test('evaluateReadiness requires explicit speaker confirmation and marks ready when all 3 essentials pass', () => {
  const camera: CameraTestResult = {
    ...makeIdleCamera(),
    status: 'user-confirmed',
    permissionGranted: true,
    previewLoaded: true,
    hasNonZeroDimensions: true,
    userConfirmed: true,
  };
  const mic: MicrophoneTestResult = {
    ...makeIdleMic(),
    status: 'verified',
    permissionGranted: true,
    signalObserved: true,
  };
  const unconfirmedSpeaker: SpeakerTestResult = {
    ...makeIdleSpeaker(),
    status: 'testing',
    soundPlayed: true,
    userConfirmed: null,
  };

  const beforeConfirm = evaluateReadiness(camera, mic, unconfirmedSpeaker, makeIdleScreen());
  assert.equal(beforeConfirm.essentialCompletedCount, 2);
  assert.equal(beforeConfirm.overallLevel, 'incomplete');

  const confirmedSpeaker: SpeakerTestResult = {
    ...unconfirmedSpeaker,
    status: 'user-confirmed',
    userConfirmed: true,
  };
  const afterConfirm = evaluateReadiness(camera, mic, confirmedSpeaker, makeIdleScreen());
  assert.equal(afterConfirm.essentialCompletedCount, 3);
  assert.equal(afterConfirm.overallLevel, 'ready');
  assert.equal(afterConfirm.headline, 'Your basic meeting setup looks ready.');
});

test('evaluateReadiness keeps skipped tests non-blocking and detects blocked permissions', () => {
  const blockedCamera: CameraTestResult = {
    ...makeIdleCamera(),
    status: 'blocked',
  };
  const skippedMic: MicrophoneTestResult = {
    ...makeIdleMic(),
    status: 'skipped',
  };
  const confirmedSpeaker: SpeakerTestResult = {
    ...makeIdleSpeaker(),
    status: 'user-confirmed',
    soundPlayed: true,
    userConfirmed: true,
  };

  const summary = evaluateReadiness(blockedCamera, skippedMic, confirmedSpeaker, makeIdleScreen());
  assert.equal(summary.overallLevel, 'blocked');
  assert.equal(summary.essentialCompletedCount, 1);
  assert.ok(summary.issues.some((i) => i.includes('Camera permission')));
});

test('formatReadinessReportText excludes raw device IDs and includes disclaimer', () => {
  const camera: CameraTestResult = {
    ...makeIdleCamera(),
    status: 'user-confirmed',
    userConfirmed: true,
    settings: { deviceLabel: 'Built-in Camera', width: 1280, height: 720 },
  };
  const mic = makeIdleMic();
  const speaker = makeIdleSpeaker();
  const screen = makeIdleScreen();
  const summary = evaluateReadiness(camera, mic, speaker, screen, new Date('2026-12-02T10:00:00Z'));

  const text = formatReadinessReportText(camera, mic, speaker, screen, summary);
  assert.ok(text.includes('DeviceCheck — Meeting Readiness Results'));
  assert.ok(text.includes(`Camera: ${getCameraSummaryLabel(camera)}`));
  assert.ok(text.includes(`Speakers: ${getSpeakerSummaryLabel(speaker)}`));
  assert.ok(text.includes('not guaranteed performance in video meeting applications'));
});
