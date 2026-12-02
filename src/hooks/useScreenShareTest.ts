import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScreenShareTestResult } from '../types/diagnostics';
import { classifyMediaError, detectEnvironment } from '../utils/errorHandling';

interface UseScreenShareTestOptions {
  hasGetDisplayMedia: boolean;
  onToast?: (toast: {
    title: string;
    description?: string;
    variant: 'info' | 'success' | 'warning' | 'error';
  }) => void;
}

export function useScreenShareTest({
  hasGetDisplayMedia,
  onToast,
}: UseScreenShareTestOptions) {
  const [result, setResult] = useState<ScreenShareTestResult>({
    status: 'idle',
    captureSupported: hasGetDisplayMedia,
    previewDisplayed: false,
    userConfirmed: null,
    error: null,
    lastUpdatedAt: null,
  });
  const [stream, setStream] = useState<MediaStream | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    setResult((prev) => ({
      ...prev,
      captureSupported: hasGetDisplayMedia,
    }));
  }, [hasGetDisplayMedia]);

  const stopTracksOnly = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    setStream(null);
  }, []);

  const stopSharing = useCallback(() => {
    stopTracksOnly();
    setResult((prev) => ({
      ...prev,
      status:
        prev.userConfirmed === true
          ? 'user-confirmed'
          : prev.previewDisplayed
            ? 'verified'
            : prev.status,
      lastUpdatedAt: Date.now(),
    }));
  }, [stopTracksOnly]);

  const startScreenShare = useCallback(async () => {
    const env = detectEnvironment();
    if (!env.isSecureContext) {
      const advice = classifyMediaError(
        Object.assign(new Error('Insecure context'), { name: 'SecurityError' }),
        'screen',
        env,
      );
      setResult((prev) => ({
        ...prev,
        status: 'blocked',
        error: advice,
        lastUpdatedAt: Date.now(),
      }));
      return;
    }

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getDisplayMedia) {
      const advice = classifyMediaError(
        Object.assign(new Error('getDisplayMedia unsupported'), { name: 'NotSupportedError' }),
        'screen',
        env,
      );
      setResult((prev) => ({
        ...prev,
        status: 'unsupported',
        captureSupported: false,
        error: advice,
        lastUpdatedAt: Date.now(),
      }));
      return;
    }

    stopTracksOnly();
    setResult((prev) => ({
      ...prev,
      status: 'requesting-permission',
      previewDisplayed: false,
      userConfirmed: null,
      error: null,
      lastUpdatedAt: Date.now(),
    }));

    try {
      const nextStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });

      const videoTrack = nextStream.getVideoTracks()[0];
      if (!videoTrack) {
        nextStream.getTracks().forEach((t) => t.stop());
        throw Object.assign(new Error('No video track returned'), { name: 'NotFoundError' });
      }

      const settings = videoTrack.getSettings() as MediaTrackSettings & { displaySurface?: string };

      videoTrack.onended = () => {
        stopTracksOnly();
        setResult((prev) => ({
          ...prev,
          status:
            prev.userConfirmed === true
              ? 'user-confirmed'
              : prev.previewDisplayed
                ? 'verified'
                : 'idle',
          lastUpdatedAt: Date.now(),
        }));
        onToast?.({
          title: 'Screen sharing stopped',
          variant: 'info',
        });
      };

      streamRef.current = nextStream;
      setStream(nextStream);
      setResult({
        status: 'active',
        captureSupported: true,
        previewDisplayed: false,
        userConfirmed: null,
        displaySurface: settings.displaySurface,
        error: null,
        lastUpdatedAt: Date.now(),
      });
      onToast?.({
        title: 'Screen sharing preview started',
        description: 'Preview is local only and never uploaded.',
        variant: 'success',
      });
    } catch (err) {
      const advice = classifyMediaError(err, 'screen', detectEnvironment());
      const nextStatus =
        advice.category === 'cancelled'
          ? 'idle'
          : advice.category === 'permission-denied' ||
              advice.category === 'insecure-context' ||
              advice.category === 'iframe-restricted'
            ? 'blocked'
            : advice.category === 'unsupported'
              ? 'unsupported'
              : 'error';
      setResult((prev) => ({
        ...prev,
        status: nextStatus,
        error: advice.category === 'cancelled' ? null : advice,
        lastUpdatedAt: Date.now(),
      }));
      if (advice.category === 'cancelled') {
        onToast?.({
          title: 'Screen selection cancelled',
          variant: 'info',
        });
      } else {
        onToast?.({
          title: advice.title,
          variant: 'error',
        });
      }
    }
  }, [stopTracksOnly, onToast]);

  const attachVideoElement = useCallback((el: HTMLVideoElement | null) => {
    videoElRef.current = el;
    if (!el || !streamRef.current) return;
    if (el.srcObject !== streamRef.current) {
      el.srcObject = streamRef.current;
    }
    const handleReady = () => {
      if (el.videoWidth > 0 && el.videoHeight > 0) {
        setResult((prev) => ({
          ...prev,
          status: prev.userConfirmed === true ? 'user-confirmed' : 'verified',
          previewDisplayed: true,
          lastUpdatedAt: Date.now(),
        }));
      }
    };
    el.onloadedmetadata = handleReady;
    el.onplaying = handleReady;
    el.play().catch(() => {});
  }, []);

  const confirmScreenShare = useCallback(
    (looksGood: boolean) => {
      if (looksGood) {
        setResult((prev) => ({
          ...prev,
          status: 'user-confirmed',
          userConfirmed: true,
          error: null,
          lastUpdatedAt: Date.now(),
        }));
        onToast?.({
          title: 'Screen sharing check confirmed',
          variant: 'success',
        });
      } else {
        setResult((prev) => ({
          ...prev,
          status: 'needs-attention',
          userConfirmed: false,
          error: {
            category: 'unknown',
            title: 'Screen sharing preview issue reported',
            summary: 'You reported that the shared screen content did not appear as expected.',
            possibleCauses: [
              'The wrong window or browser tab was selected.',
              'Operating system screen recording permission needs to be refreshed.',
            ],
            steps: [
              'Click Stop Sharing, then run Test Screen Sharing again and select a different window.',
              'Check System Settings > Privacy & Security > Screen Recording if the preview appears blank.',
            ],
          },
          lastUpdatedAt: Date.now(),
        }));
      }
    },
    [onToast],
  );

  const skipScreenShare = useCallback(() => {
    stopTracksOnly();
    setResult((prev) => ({
      ...prev,
      status: 'skipped',
      previewDisplayed: false,
      userConfirmed: null,
      error: null,
      lastUpdatedAt: Date.now(),
    }));
  }, [stopTracksOnly]);

  const resetScreenShare = useCallback(() => {
    stopTracksOnly();
    setResult({
      status: 'idle',
      captureSupported: hasGetDisplayMedia,
      previewDisplayed: false,
      userConfirmed: null,
      error: null,
      lastUpdatedAt: null,
    });
  }, [stopTracksOnly, hasGetDisplayMedia]);

  useEffect(() => {
    return () => {
      stopTracksOnly();
    };
  }, [stopTracksOnly]);

  return {
    result,
    stream,
    isActive: Boolean(stream),
    startScreenShare,
    stopSharing,
    attachVideoElement,
    confirmScreenShare,
    skipScreenShare,
    resetScreenShare,
  };
}
