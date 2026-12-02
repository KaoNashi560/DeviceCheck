import type { AudioActivityLevel } from '../types/diagnostics';

/**
 * Computes normalized RMS (0..1) from Web Audio AnalyserNode time-domain byte samples (0..255, center 128).
 * Note: Digital signal activity only, not calibrated dB SPL.
 */
export function computeNormalizedRms(samples: Uint8Array): number {
  if (samples.length === 0) {
    return 0;
  }
  let sumSquares = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const normalized = (samples[i] - 128) / 128;
    sumSquares += normalized * normalized;
  }
  const rms = Math.sqrt(sumSquares / samples.length);
  // Boost gently for human visual feedback while clamping strictly to [0, 1]
  return Math.min(1, Math.max(0, rms * 2.4));
}

export function smoothLevel(previous: number, target: number, attack = 0.42, release = 0.14): number {
  const factor = target > previous ? attack : release;
  const next = previous + (target - previous) * factor;
  return Math.min(1, Math.max(0, next));
}

export function classifyAudioActivity(level: number): AudioActivityLevel {
  if (level < 0.015) {
    return 'no-signal';
  }
  if (level < 0.05) {
    return 'low';
  }
  if (level < 0.25) {
    return 'detected';
  }
  return 'strong';
}

export function getAudioActivityLabel(level: AudioActivityLevel): string {
  switch (level) {
    case 'no-signal':
      return 'No Signal Detected';
    case 'low':
      return 'Low Input';
    case 'detected':
      return 'Input Detected';
    case 'strong':
      return 'Strong Input';
  }
}

export function selectSupportedRecorderMimeType(
  isTypeSupported?: (mimeType: string) => boolean,
): string | null {
  if (!isTypeSupported) {
    return null;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
    'audio/ogg',
  ];
  for (const mime of candidates) {
    try {
      if (isTypeSupported(mime)) {
        return mime;
      }
    } catch {
      // Ignore browser throwing on unknown codec strings
    }
  }
  return null;
}

export function formatDurationSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
