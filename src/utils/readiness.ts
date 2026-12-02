import type {
  CameraTestResult,
  MicrophoneTestResult,
  ReadinessSummaryData,
  ScreenShareTestResult,
  SpeakerTestResult,
  TestStatus,
} from '../types/diagnostics';

export function isCameraComplete(camera: CameraTestResult): boolean {
  return (
    camera.status === 'user-confirmed' ||
    camera.status === 'verified' ||
    (camera.previewLoaded && camera.hasNonZeroDimensions && camera.userConfirmed === true)
  );
}

export function isMicrophoneComplete(mic: MicrophoneTestResult): boolean {
  return (
    mic.status === 'user-confirmed' ||
    mic.playbackConfirmed === true ||
    (mic.signalObserved && mic.status === 'verified')
  );
}

export function isSpeakerComplete(speaker: SpeakerTestResult): boolean {
  return speaker.status === 'user-confirmed' && speaker.userConfirmed === true;
}

export function isScreenShareComplete(screen: ScreenShareTestResult): boolean {
  return screen.status === 'user-confirmed' && screen.userConfirmed === true;
}

export function isFailureStatus(status: TestStatus): boolean {
  return status === 'blocked' || status === 'error' || status === 'needs-attention';
}

export function getStatusDisplayLabel(status: TestStatus): string {
  switch (status) {
    case 'idle':
      return 'Not Tested';
    case 'requesting-permission':
      return 'Requesting Permission';
    case 'testing':
      return 'Testing';
    case 'active':
      return 'Active';
    case 'verified':
      return 'Working';
    case 'user-confirmed':
      return 'Confirmed';
    case 'needs-attention':
      return 'Needs Attention';
    case 'blocked':
      return 'Permission Denied';
    case 'unsupported':
      return 'Unsupported';
    case 'skipped':
      return 'Skipped';
    case 'error':
      return 'Issue Detected';
  }
}

export function getCameraSummaryLabel(camera: CameraTestResult): string {
  if (camera.status === 'user-confirmed') {
    return 'Working — Confirmed by you';
  }
  if (camera.status === 'verified') {
    return 'Video Displayed — Confirm clarity';
  }
  return getStatusDisplayLabel(camera.status);
}

export function getMicrophoneSummaryLabel(mic: MicrophoneTestResult): string {
  if (mic.status === 'user-confirmed' || mic.playbackConfirmed === true) {
    return 'Input & Playback — Confirmed by you';
  }
  if (mic.status === 'verified' || mic.signalObserved) {
    return 'Input Detected';
  }
  return getStatusDisplayLabel(mic.status);
}

export function getSpeakerSummaryLabel(speaker: SpeakerTestResult): string {
  if (speaker.status === 'user-confirmed' && speaker.userConfirmed) {
    return 'Sound Heard — Confirmed by you';
  }
  if (speaker.soundPlayed && speaker.userConfirmed === false) {
    return 'Needs Attention — Sound not heard';
  }
  if (speaker.soundPlayed && speaker.userConfirmed === null) {
    return 'Sound Played — Awaiting your confirmation';
  }
  return getStatusDisplayLabel(speaker.status);
}

export function getScreenSummaryLabel(screen: ScreenShareTestResult): string {
  if (screen.status === 'user-confirmed' && screen.userConfirmed) {
    return 'Preview Verified — Confirmed by you';
  }
  if (screen.status === 'verified') {
    return 'Local Preview Active';
  }
  return getStatusDisplayLabel(screen.status);
}

export function evaluateReadiness(
  camera: CameraTestResult,
  mic: MicrophoneTestResult,
  speaker: SpeakerTestResult,
  screen: ScreenShareTestResult,
  now: Date = new Date(),
): ReadinessSummaryData {
  const essentialStatuses = [camera.status, mic.status, speaker.status];
  const cameraPassed = isCameraComplete(camera);
  const micPassed = isMicrophoneComplete(mic);
  const speakerPassed = isSpeakerComplete(speaker);

  const essentialCompletedCount = [cameraPassed, micPassed, speakerPassed].filter(Boolean).length;
  const essentialTotalCount = 3;

  const issues: string[] = [];
  const nextSteps: string[] = [];

  if (camera.status === 'blocked') {
    issues.push('Camera permission was blocked by the browser.');
    nextSteps.push('Allow camera access in your browser site settings and retest.');
  } else if (camera.status === 'error' || camera.status === 'needs-attention') {
    issues.push(camera.error?.title || 'Camera needs attention before your meeting.');
    nextSteps.push(camera.error?.steps[0] || 'Check camera connection or switch camera device.');
  } else if (!cameraPassed && camera.status !== 'skipped' && camera.status !== 'unsupported') {
    nextSteps.push('Run and confirm the Camera test.');
  }

  if (mic.status === 'blocked') {
    issues.push('Microphone permission was blocked by the browser.');
    nextSteps.push('Allow microphone access in your browser site settings and retest.');
  } else if (mic.status === 'error' || mic.status === 'needs-attention') {
    issues.push(mic.error?.title || 'Microphone input or playback needs attention.');
    nextSteps.push(
      mic.error?.steps[0] || 'Speak closer to the microphone or choose a different input device.',
    );
  } else if (!micPassed && mic.status !== 'skipped' && mic.status !== 'unsupported') {
    nextSteps.push('Run the Microphone test and verify your input level or voice playback.');
  }

  if (speaker.status === 'needs-attention' || speaker.userConfirmed === false) {
    issues.push('Speaker test sound was not heard.');
    nextSteps.push('Check system volume, mute controls, and selected audio output device.');
  } else if (speaker.status === 'error' || speaker.status === 'blocked') {
    issues.push(speaker.error?.title || 'Speaker playback encountered an error.');
    nextSteps.push('Click Play Test Sound again and verify audio output settings.');
  } else if (!speakerPassed && speaker.status !== 'skipped' && speaker.status !== 'unsupported') {
    nextSteps.push('Play the Speaker test sound and confirm you can hear it.');
  }

  if (screen.status === 'blocked' || screen.status === 'error' || screen.status === 'needs-attention') {
    issues.push(screen.error?.title || 'Optional screen sharing test encountered an issue.');
    nextSteps.push('If you plan to present, check screen recording permissions and retry.');
  }

  const anyBlocked = essentialStatuses.some((s) => s === 'blocked');
  const anyFailure = essentialStatuses.some((s) => isFailureStatus(s));
  const anySkipped = essentialStatuses.some((s) => s === 'skipped');

  let overallLevel: ReadinessSummaryData['overallLevel'];
  let headline: string;
  let subheadline: string;

  if (anyBlocked) {
    overallLevel = 'blocked';
    headline = 'Permissions are needed for some devices.';
    subheadline =
      'One or more essential devices were blocked. Update browser permissions and retest.';
  } else if (anyFailure) {
    overallLevel = 'attention';
    headline = 'Some devices need attention.';
    subheadline =
      'Review the highlighted items below before joining your meeting.';
  } else if (essentialCompletedCount === essentialTotalCount) {
    overallLevel = 'ready';
    headline = 'Your basic meeting setup looks ready.';
    subheadline =
      'Camera, microphone, and speaker checks completed in this browser.';
  } else if (anySkipped && essentialCompletedCount > 0) {
    overallLevel = 'incomplete';
    headline = 'Your setup was partially tested.';
    subheadline = `${essentialCompletedCount} of 3 essential checks completed (some checks were skipped).`;
  } else {
    overallLevel = 'incomplete';
    headline = "Your setup hasn't been fully tested yet.";
    subheadline = `${essentialCompletedCount} of 3 essential checks completed so far.`;
  }

  if (nextSteps.length === 0 && overallLevel === 'ready') {
    nextSteps.push('Join your meeting with the same camera, microphone, and output device selected.');
    if (screen.status === 'idle') {
      nextSteps.push('Optional: test Screen Sharing if you plan to present slides or share your screen.');
    }
  }

  return {
    overallLevel,
    headline,
    subheadline,
    essentialCompletedCount,
    essentialTotalCount,
    issues,
    nextSteps,
    generatedAt: now,
  };
}

export function formatReadinessReportText(
  camera: CameraTestResult,
  mic: MicrophoneTestResult,
  speaker: SpeakerTestResult,
  screen: ScreenShareTestResult,
  summary: ReadinessSummaryData,
): string {
  const lines = [
    'DeviceCheck — Meeting Readiness Results',
    `Tested: ${summary.generatedAt.toLocaleString()}`,
    '',
    `Camera: ${getCameraSummaryLabel(camera)}`,
    `Microphone: ${getMicrophoneSummaryLabel(mic)}`,
    `Speakers: ${getSpeakerSummaryLabel(speaker)}`,
    `Screen Sharing (Optional): ${getScreenSummaryLabel(screen)}`,
    '',
    `Overall: ${summary.headline}`,
    `Progress: ${summary.essentialCompletedCount} of ${summary.essentialTotalCount} essential checks completed`,
  ];

  if (summary.issues.length > 0) {
    lines.push('', 'Identified Issues:');
    for (const issue of summary.issues) {
      lines.push(`- ${issue}`);
    }
  }

  if (summary.nextSteps.length > 0) {
    lines.push('', 'Suggested Next Steps:');
    for (const step of summary.nextSteps) {
      lines.push(`- ${step}`);
    }
  }

  lines.push(
    '',
    'Note: Results reflect browser-side tests, not guaranteed performance in video meeting applications.',
  );

  return lines.join('\n');
}
