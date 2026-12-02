# DeviceCheck

**Test your setup. Join with confidence.**

DeviceCheck is a static, browser-based meeting readiness tester that helps users verify their webcam, microphone, speakers, and screen sharing before joining an online video call. Everything runs locally in the browser with no backend, no user accounts, and no media uploads.

## Core Features

- **Camera Test**: User-initiated `getUserMedia()` webcam preview, device switching, resolution preference (`Automatic`, `720p`, `1080p`) with automatic constraint fallback, preview-only mirroring, reported settings, and preview frame-rate estimation (`requestVideoFrameCallback`).
- **Microphone Test**: Audio-only capture, real-time Web Audio `AnalyserNode` waveform bar visualization (without routing live mic audio to speakers), digital signal activity classification, optional `getSupportedConstraints()` processing toggles, and a local in-memory voice sample recorder (up to 10s) with playback verification.
- **Speaker & Audio Output Test**: Locally synthesized 16-bit PCM WAV chime played through an `HTMLAudioElement` with volume control, optional output device selection (`selectAudioOutput()` / `setSinkId()` where supported), and explicit user hearing confirmation.
- **Optional Screen Sharing Test**: User-initiated `getDisplayMedia()` local preview with native stop detection and privacy assurance.
- **Guided & Quick Modes**: Step-by-step wizard or independent device tabs sharing a single state model and cleanup lifecycle.
- **Meeting Readiness Report**: Accurate essential check progress (`X of 3`), plain-text clipboard copy, clean `@media print` stylesheet, and full session reset.
- **Smart Troubleshooting & Browser Capabilities**: Contextual error classification (`NotAllowedError`, `NotFoundError`, `NotReadableError`, `OverconstrainedError`, `SecurityError`, iframe restrictions) and honest browser capability detection.

## Installation & Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in a supported browser.

## Running Automated Tests

Pure logic modules (readiness evaluation, error classification, RMS audio math, and WAV chime synthesis) are tested via Node's built-in test runner:

```bash
npx --yes tsx --test src/utils/*.test.ts
```

## Building for Production & Static Deployment

```bash
npm run build
```

This generates a static bundle in `dist/` compatible with Netlify, Vercel, Cloudflare Pages, and GitHub Pages without any server runtime.

## Browser Permissions, HTTPS & Compatibility

- **HTTPS Requirement**: Browsers require a secure context (`https://` or `localhost`) to access `navigator.mediaDevices`.
- **Embedded Frames**: Running inside restricted iframes may block camera, microphone, or screen-capture permissions; open in a standalone HTTPS tab when prompted.
- **Speaker Selection**: `selectAudioOutput()` and `setSinkId()` are not supported in all desktop/mobile browsers (such as iOS Safari). When unavailable, DeviceCheck uses the system default output and explains how to change speakers at the OS level.
- **Screen Sharing**: `getDisplayMedia()` is generally unavailable on mobile browsers; screen sharing is treated as optional.

## Privacy Architecture

- Zero backend servers, databases, analytics, or external AI APIs.
- Media capture never starts automatically on page load.
- Recorded voice samples remain in browser memory (`Blob` + object URL) and are immediately revoked when deleted, replaced, reset, or when the page closes.
- Diagnostic results are never saved across sessions.

## Adding New Diagnostic Checks

1. Add result types in `src/types/diagnostics.ts`.
2. Create a dedicated hook in `src/hooks/` that encapsulates `MediaStream` acquisition and deterministic `stop()` cleanup on unmount/reset.
3. Update pure evaluation helpers in `src/utils/readiness.ts` and add assertions in `src/utils/readiness.test.ts`.
4. Render the UI panel under `src/components/` and wire it into `src/App.tsx`.
