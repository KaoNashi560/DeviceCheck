import type { MediaErrorCategory, TestKind, TroubleshootingAdvice } from '../types/diagnostics';

export interface EnvironmentInfo {
  isSecureContext: boolean;
  isInIframe: boolean;
}

export function detectEnvironment(): EnvironmentInfo {
  if (typeof window === 'undefined') {
    return { isSecureContext: true, isInIframe: false };
  }
  let isInIframe = false;
  try {
    isInIframe = window.self !== window.top;
  } catch {
    isInIframe = true;
  }
  return {
    isSecureContext: Boolean(window.isSecureContext),
    isInIframe,
  };
}

function deviceNoun(kind: TestKind): string {
  switch (kind) {
    case 'camera':
      return 'camera';
    case 'microphone':
      return 'microphone';
    case 'speakers':
      return 'speakers';
    case 'screen':
      return 'screen sharing';
  }
}

export function classifyMediaError(
  error: unknown,
  kind: TestKind,
  env: EnvironmentInfo = { isSecureContext: true, isInIframe: false },
): TroubleshootingAdvice {
  const noun = deviceNoun(kind);
  const errName =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name: unknown }).name)
      : '';
  const errMessage =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : typeof error === 'string'
        ? error
        : 'Unknown browser media error';

  const technicalDetail = errName ? `${errName}: ${errMessage}` : errMessage;

  if (!env.isSecureContext) {
    return {
      category: 'insecure-context',
      title: 'HTTPS connection required',
      summary: `Browsers restrict ${noun} access on insecure pages. Open DeviceCheck over HTTPS or localhost.`,
      possibleCauses: [
        'The page was opened over plain HTTP instead of HTTPS.',
        'The local host address is not treated as a secure context by your browser.',
      ],
      steps: [
        'Switch to the HTTPS version of this page.',
        'If running locally, open http://localhost:3000 instead of a LAN IP address.',
        'Reload the page and try the test again.',
      ],
      technicalDetail,
    };
  }

  if (
    env.isInIframe &&
    (errName === 'NotAllowedError' ||
      errName === 'SecurityError' ||
      /permissions policy|feature policy|disallowed/i.test(errMessage))
  ) {
    return {
      category: 'iframe-restricted',
      title: `Embedded preview blocked ${noun} access`,
      summary: `This page is running inside an embedded frame whose permission policy may prevent ${noun} access.`,
      possibleCauses: [
        'The parent preview frame restricts camera, microphone, or screen-capture permissions.',
        'Browser permission prompts were suppressed inside the embedded container.',
      ],
      steps: [
        'Open DeviceCheck directly in its own HTTPS browser tab.',
        'Check your browser address bar for a blocked permission icon.',
        'Try again once opened as a standalone page.',
      ],
      technicalDetail,
    };
  }

  // User explicitly cancelled screen picker vs permission denial
  if (kind === 'screen' && errName === 'NotAllowedError' && /cancel|dismiss|abort/i.test(errMessage)) {
    return {
      category: 'cancelled',
      title: 'Screen sharing selection was cancelled',
      summary: 'No screen, window, or tab was shared because the browser picker was dismissed.',
      possibleCauses: [
        'You clicked Cancel or closed the screen-sharing prompt.',
        'No screen source was selected.',
      ],
      steps: [
        'Click Test Screen Sharing again when you are ready.',
        'Choose a screen, window, or browser tab in the prompt and confirm.',
      ],
      technicalDetail,
    };
  }

  if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
    return {
      category: 'permission-denied',
      title: `We couldn't access your ${noun}`,
      summary: `Your browser blocked ${noun} access or the permission prompt was dismissed.`,
      possibleCauses: [
        `Permission for ${noun} was denied for this site.`,
        'Your operating system privacy settings block browser access.',
        kind === 'screen'
          ? 'Screen recording permission is disabled in your OS privacy settings.'
          : 'A browser extension or corporate policy is blocking hardware access.',
      ],
      steps: [
        'Look for the camera or lock icon near your browser address bar and allow access.',
        kind === 'screen'
          ? 'On macOS or Windows, ensure your browser has Screen Recording permission in System Settings.'
          : `Confirm your operating system allows your browser to use the ${noun}.`,
        'Return here and click Retry.',
      ],
      technicalDetail,
    };
  }

  if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
    return {
      category: 'not-found',
      title: `No ${noun} detected`,
      summary: `Your browser could not find an available ${noun} device to test.`,
      possibleCauses: [
        `No ${noun} is currently connected or enabled.`,
        'A USB webcam or headset cable is loose or unplugged.',
        'The built-in device is disabled in operating system settings.',
      ],
      steps: [
        `Check that your ${noun} is plugged in and powered on.`,
        'If using a laptop privacy shutter or hardware switch, ensure the device is enabled.',
        'Reconnect the device and click Retry.',
      ],
      technicalDetail,
    };
  }

  if (errName === 'NotReadableError' || errName === 'TrackStartError') {
    return {
      category: 'device-busy',
      title: `Your ${noun} appears busy or unavailable`,
      summary: `The browser detected your ${noun}, but could not start reading from it.`,
      possibleCauses: [
        'Another app (such as Zoom, Teams, Meet, OBS, or Discord) is currently using it.',
        'A browser tab in the background still holds an active capture session.',
        'A temporary driver or USB hub glitch prevented initialization.',
      ],
      steps: [
        'Close other video conferencing or recording apps that may be using the device.',
        'If another browser tab is in a call, close or mute that tab.',
        'Unplug and reconnect external USB devices if needed, then click Retry.',
      ],
      technicalDetail,
    };
  }

  if (errName === 'OverconstrainedError' || errName === 'ConstraintNotSatisfiedError') {
    return {
      category: 'overconstrained',
      title: 'Requested device settings are not supported',
      summary: `Your ${noun} could not satisfy the selected resolution or audio setting.`,
      possibleCauses: [
        'The chosen resolution (such as 1080p) is higher than this device supports.',
        'A selected device ID is no longer available.',
      ],
      steps: [
        'Switch the resolution preference back to Automatic.',
        'Select a different device from the dropdown list.',
        'Click Retry to test with default settings.',
      ],
      technicalDetail,
    };
  }

  if (errName === 'AbortError') {
    return {
      category: 'aborted',
      title: `The ${noun} test was interrupted`,
      summary: `The browser stopped starting your ${noun} before it finished initializing.`,
      possibleCauses: [
        'The device was disconnected or switched mid-initialization.',
        'An OS hardware change interrupted the capture request.',
      ],
      steps: [
        'Wait a couple of seconds for your device to settle.',
        'Click Retry to start the test again.',
      ],
      technicalDetail,
    };
  }

  if (errName === 'SecurityError') {
    return {
      category: 'insecure-context',
      title: 'Browser security policy blocked access',
      summary: `Your browser security settings prevented ${noun} access on this page.`,
      possibleCauses: [
        'The page is not served over a trusted HTTPS context.',
        'An iframe sandbox or permissions policy restricts media capture.',
      ],
      steps: [
        'Ensure the page URL starts with https:// (or localhost).',
        'Open DeviceCheck in a standalone browser window if embedded.',
      ],
      technicalDetail,
    };
  }

  if (errName === 'TypeError' || errName === 'NotSupportedError') {
    return {
      category: 'unsupported',
      title: `${noun.charAt(0).toUpperCase() + noun.slice(1)} is not supported in this browser`,
      summary: `This browser or environment does not expose the API required to test ${noun}.`,
      possibleCauses: [
        'You are using an older browser version or an in-app mobile webview.',
        'Screen sharing is unavailable on most mobile browsers.',
      ],
      steps: [
        'Try opening DeviceCheck in a recent version of Chrome, Edge, Firefox, or Safari.',
        'You can skip this step and continue checking your other devices.',
      ],
      technicalDetail,
    };
  }

  if (kind === 'speakers' && /play|autoplay|notallowed/i.test(errName + errMessage)) {
    return {
      category: 'playback-blocked',
      title: 'Audio playback was blocked or failed',
      summary: 'Your browser prevented the test sound from playing or could not initialize audio output.',
      possibleCauses: [
        'Browser autoplay restrictions required a direct button click.',
        'The selected audio output device disconnected.',
      ],
      steps: [
        'Click Play Test Sound directly to trigger audio from a user gesture.',
        'Check that your headphones or speakers are connected and not muted.',
      ],
      technicalDetail,
    };
  }

  const fallbackCategory: MediaErrorCategory =
    kind === 'screen' && errName === 'NotAllowedError' ? 'permission-denied' : 'unknown';

  return {
    category: fallbackCategory,
    title: `Could not complete ${noun} test`,
    summary: `An unexpected issue occurred while starting ${noun}.`,
    possibleCauses: [
      'A temporary browser or driver issue prevented capture.',
      'The selected device became unavailable.',
    ],
    steps: [
      'Check your device connection and browser permissions.',
      'Click Retry to test again, or select another device.',
    ],
    technicalDetail,
  };
}
