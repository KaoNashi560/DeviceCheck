import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  CameraSettingsInfo,
  CameraTestResult,
  ResolutionPreference,
} from '../types/diagnostics';
import { classifyMediaError, detectEnvironment } from '../utils/errorHandling';

interface UseCameraTestOptions {
  onDevicesNeedRefresh?: () => Promise<unknown>;
  onToast?: (toast: {
    title: string;
    description?: string;
    variant: 'info' | 'success' | 'warning' | 'error';
  }) => void;
}

const INITIAL_CAMERA_RESULT: CameraTestResult = {
  status: 'idle',
  permissionGranted: false,
  previewLoaded: false,
  hasNonZeroDimensions: false,
  userConfirmed: null,
  settings: null,
  error: null,
  lastUpdatedAt: null,
};

function buildVideoConstraints(
  deviceId: string | null,
  resolution: ResolutionPreference,
): MediaTrackConstraints | boolean {
  const constraints: MediaTrackConstraints = {};
  if (deviceId) {
    constraints.deviceId = { exact: deviceId };
  }
  if (resolution === '720p') {
    constraints.width = { ideal: 1280 };
    constraints.height = { ideal: 720 };
  } else if (resolution === '1080p') {
    constraints.width = { ideal: 1920 };
    constraints.height = { ideal: 1080 };
  }
  return Object.keys(constraints).length > 0 ? constraints : true;
}

export function useCameraTest({ onDevicesNeedRefresh, onToast }: UseCameraTestOptions = {}) {
  const [result, setResult] = useState<CameraTestResult>(INITIAL_CAMERA_RESULT);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [resolution, setResolution] = useState<ResolutionPreference>('auto');
  const [mirrored, setMirrored] = useState<boolean>(true);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const requestSeqRef = useRef<number>(0);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const frameCallbackIdRef = useRef<number | null>(null);

  const cancelFrameMonitor = useCallback(() => {
    const vid = videoElRef.current as (HTMLVideoElement & {
      cancelVideoFrameCallback?: (id: number) => void;
    }) | null;
    if (frameCallbackIdRef.current !== null && vid?.cancelVideoFrameCallback) {
      try {
        vid.cancelVideoFrameCallback(frameCallbackIdRef.current);
      } catch {
        // Ignore if already stopped
      }
    }
    frameCallbackIdRef.current = null;
  }, []);

  const stopTracksOnly = useCallback(() => {
    cancelFrameMonitor();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    setStream(null);
    setPlaybackError(null);
  }, [cancelFrameMonitor]);

  const stopCamera = useCallback(
    (preserveConfirmedStatus = true) => {
      requestSeqRef.current += 1;
      stopTracksOnly();
      setResult((prev) => {
        if (preserveConfirmedStatus && prev.status === 'user-confirmed') {
          return prev;
        }
        if (prev.status === 'active' || prev.status === 'requesting-permission' || prev.status === 'testing') {
          return {
            ...prev,
            status: prev.previewLoaded && prev.hasNonZeroDimensions ? 'verified' : 'idle',
            lastUpdatedAt: Date.now(),
          };
        }
        return prev;
      });
    },
    [stopTracksOnly],
  );

  const startCamera = useCallback(
    async (overrideDeviceId?: string, overrideResolution?: ResolutionPreference) => {
      const targetDeviceId = overrideDeviceId !== undefined ? overrideDeviceId : selectedDeviceId;
      const targetResolution = overrideResolution !== undefined ? overrideResolution : resolution;

      const env = detectEnvironment();
      if (!env.isSecureContext) {
        const advice = classifyMediaError(
          Object.assign(new Error('Insecure context'), { name: 'SecurityError' }),
          'camera',
          env,
        );
        setResult({
          ...INITIAL_CAMERA_RESULT,
          status: 'blocked',
          error: advice,
          lastUpdatedAt: Date.now(),
        });
        return;
      }

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        const advice = classifyMediaError(
          Object.assign(new Error('getUserMedia unsupported'), { name: 'NotSupportedError' }),
          'camera',
          env,
        );
        setResult({
          ...INITIAL_CAMERA_RESULT,
          status: 'unsupported',
          error: advice,
          lastUpdatedAt: Date.now(),
        });
        return;
      }

      const seq = ++requestSeqRef.current;
      stopTracksOnly();

      setResult((prev) => ({
        ...prev,
        status: 'requesting-permission',
        previewLoaded: false,
        hasNonZeroDimensions: false,
        userConfirmed: null,
        error: null,
        lastUpdatedAt: Date.now(),
      }));

      try {
        let nextStream: MediaStream;
        try {
          nextStream = await navigator.mediaDevices.getUserMedia({
            video: buildVideoConstraints(targetDeviceId || null, targetResolution),
            audio: false,
          });
        } catch (err) {
          // Graceful constraint fallback if specific resolution/device overconstrained
          if (
            err &&
            typeof err === 'object' &&
            'name' in err &&
            (err as { name: string }).name === 'OverconstrainedError' &&
            targetResolution !== 'auto'
          ) {
            setResolution('auto');
            nextStream = await navigator.mediaDevices.getUserMedia({
              video: targetDeviceId ? { deviceId: { exact: targetDeviceId } } : true,
              audio: false,
            });
            onToast?.({
              title: 'Switched to Automatic resolution',
              description: 'Your camera did not support the requested resolution preference.',
              variant: 'info',
            });
          } else {
            throw err;
          }
        }

        // Ignore stale request if user clicked stop or switched devices while waiting
        if (seq !== requestSeqRef.current) {
          nextStream.getTracks().forEach((t) => t.stop());
          return;
        }

        const videoTrack = nextStream.getVideoTracks()[0];
        if (!videoTrack) {
          nextStream.getTracks().forEach((t) => t.stop());
          throw Object.assign(new Error('No video track returned'), { name: 'NotFoundError' });
        }

        const trackSettings = videoTrack.getSettings();
        if (trackSettings.deviceId) {
          setSelectedDeviceId(trackSettings.deviceId);
        }

        const settingsInfo: CameraSettingsInfo = {
          deviceLabel: videoTrack.label || 'Connected camera',
          width: trackSettings.width,
          height: trackSettings.height,
          reportedFrameRate:
            typeof trackSettings.frameRate === 'number'
              ? Math.round(trackSettings.frameRate * 10) / 10
              : undefined,
          facingMode: trackSettings.facingMode,
        };

        videoTrack.onended = () => {
          if (seq !== requestSeqRef.current) return;
          stopTracksOnly();
          const advice = classifyMediaError(
            Object.assign(new Error('Camera track ended unexpectedly'), { name: 'AbortError' }),
            'camera',
            detectEnvironment(),
          );
          setResult((prev) => ({
            ...prev,
            status: 'needs-attention',
            permissionGranted: true,
            previewLoaded: false,
            hasNonZeroDimensions: false,
            error: {
              ...advice,
              title: 'Camera disconnected during test',
              summary: 'Your active camera stream stopped. Select another camera or reconnect it to retest.',
            },
            lastUpdatedAt: Date.now(),
          }));
          onToast?.({
            title: 'Camera disconnected',
            description: 'Active camera stream ended unexpectedly.',
            variant: 'warning',
          });
          void onDevicesNeedRefresh?.();
        };

        streamRef.current = nextStream;
        setStream(nextStream);
        setResult({
          status: 'active',
          permissionGranted: true,
          previewLoaded: false,
          hasNonZeroDimensions: false,
          userConfirmed: null,
          settings: settingsInfo,
          error: null,
          lastUpdatedAt: Date.now(),
        });

        await onDevicesNeedRefresh?.();
        onToast?.({
          title: 'Camera enabled',
          description: settingsInfo.deviceLabel,
          variant: 'success',
        });
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        const advice = classifyMediaError(err, 'camera', detectEnvironment());
        const nextStatus =
          advice.category === 'permission-denied' ||
          advice.category === 'insecure-context' ||
          advice.category === 'iframe-restricted'
            ? 'blocked'
            : advice.category === 'unsupported'
              ? 'unsupported'
              : 'error';

        setResult({
          status: nextStatus,
          permissionGranted: false,
          previewLoaded: false,
          hasNonZeroDimensions: false,
          userConfirmed: null,
          settings: null,
          error: advice,
          lastUpdatedAt: Date.now(),
        });
        onToast?.({
          title: advice.title,
          variant: 'error',
        });
      }
    },
    [selectedDeviceId, resolution, stopTracksOnly, onDevicesNeedRefresh, onToast],
  );

  const attachVideoElement = useCallback(
    (el: HTMLVideoElement | null) => {
      cancelFrameMonitor();
      videoElRef.current = el;
      if (!el || !streamRef.current) return;

      if (el.srcObject !== streamRef.current) {
        el.srcObject = streamRef.current;
      }

      const handleReady = () => {
        const w = el.videoWidth;
        const h = el.videoHeight;
        const hasDims = w > 0 && h > 0;
        setResult((prev) => {
          if (prev.status === 'idle' || prev.status === 'error' || prev.status === 'blocked') {
            return prev;
          }
          const nextStatus = prev.userConfirmed === true ? 'user-confirmed' : hasDims ? 'verified' : 'active';
          return {
            ...prev,
            status: nextStatus,
            previewLoaded: true,
            hasNonZeroDimensions: hasDims,
            settings: prev.settings
              ? {
                  ...prev.settings,
                  width: prev.settings.width ?? (hasDims ? w : undefined),
                  height: prev.settings.height ?? (hasDims ? h : undefined),
                }
              : null,
            lastUpdatedAt: Date.now(),
          };
        });
      };

      el.onloadedmetadata = handleReady;
      el.onplaying = handleReady;
      el.play().catch(() => {
        setPlaybackError('Preview playback was paused by the browser. Click Retry to resume.');
      });

      const rvfcEl = el as HTMLVideoElement & {
        requestVideoFrameCallback?: (cb: (now: number) => void) => number;
      };
      if (typeof rvfcEl.requestVideoFrameCallback === 'function') {
        let frames = 0;
        let windowStart = performance.now();
        const tick = (now: number) => {
          frames += 1;
          const elapsed = now - windowStart;
          if (elapsed >= 1200) {
            const fps = Math.round((frames * 1000) / elapsed);
            setResult((prev) =>
              prev.settings
                ? {
                    ...prev,
                    settings: { ...prev.settings, measuredPreviewFps: fps },
                  }
                : prev,
            );
            frames = 0;
            windowStart = now;
          }
          if (streamRef.current && videoElRef.current === el) {
            frameCallbackIdRef.current = rvfcEl.requestVideoFrameCallback!(tick);
          }
        };
        frameCallbackIdRef.current = rvfcEl.requestVideoFrameCallback(tick);
      }
    },
    [cancelFrameMonitor],
  );

  const confirmCamera = useCallback(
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
          title: 'Camera check confirmed',
          variant: 'success',
        });
      } else {
        setResult((prev) => ({
          ...prev,
          status: 'needs-attention',
          userConfirmed: false,
          error: {
            category: 'unknown',
            title: 'Camera preview issue reported',
            summary: 'Your browser received a stream, but the image looked black, blurry, or incorrect.',
            possibleCauses: [
              'A physical webcam privacy cover or slider is closed.',
              'The wrong camera (such as a virtual camera) is selected.',
              'Lighting is very dark or the lens needs cleaning.',
            ],
            steps: [
              'Check if a laptop webcam shutter is covering the lens.',
              'Try selecting a different camera from the device dropdown.',
              'Adjust lighting or switch resolution back to Automatic.',
            ],
          },
          lastUpdatedAt: Date.now(),
        }));
      }
    },
    [onToast],
  );

  const skipCamera = useCallback(() => {
    stopTracksOnly();
    setResult({
      ...INITIAL_CAMERA_RESULT,
      status: 'skipped',
      lastUpdatedAt: Date.now(),
    });
  }, [stopTracksOnly]);

  const resetCamera = useCallback(() => {
    requestSeqRef.current += 1;
    stopTracksOnly();
    setResult(INITIAL_CAMERA_RESULT);
  }, [stopTracksOnly]);

  const switchDevice = useCallback(
    async (deviceId: string) => {
      setSelectedDeviceId(deviceId);
      if (streamRef.current) {
        await startCamera(deviceId, resolution);
      }
    },
    [startCamera, resolution],
  );

  const changeResolution = useCallback(
    async (nextRes: ResolutionPreference) => {
      setResolution(nextRes);
      if (streamRef.current) {
        await startCamera(selectedDeviceId, nextRes);
      }
    },
    [startCamera, selectedDeviceId],
  );

  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
      stopTracksOnly();
    };
  }, [stopTracksOnly]);

  return {
    result,
    stream,
    isActive: Boolean(stream),
    selectedDeviceId,
    resolution,
    mirrored,
    playbackError,
    setMirrored,
    startCamera,
    stopCamera,
    switchDevice,
    changeResolution,
    attachVideoElement,
    confirmCamera,
    skipCamera,
    resetCamera,
  };
}
