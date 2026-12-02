import { useCallback, useEffect, useState } from 'react';
import type { BrowserCapabilities, PermissionQueryState } from '../types/diagnostics';
import { selectSupportedRecorderMimeType } from '../utils/audioMath';
import { detectEnvironment } from '../utils/errorHandling';

function detectCapabilitiesSnapshot(): BrowserCapabilities {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      isSecureContext: true,
      isInIframe: false,
      hasMediaDevices: false,
      hasGetUserMedia: false,
      hasEnumerateDevices: false,
      hasWebAudio: false,
      hasMediaRecorder: false,
      supportedRecorderMimeType: null,
      hasSelectAudioOutput: false,
      hasSetSinkId: false,
      hasGetDisplayMedia: false,
      supportedConstraints: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        width: false,
        height: false,
        frameRate: false,
      },
      cameraPermission: 'unavailable',
      microphonePermission: 'unavailable',
    };
  }

  const env = detectEnvironment();
  const md = navigator.mediaDevices;
  const hasMediaDevices = Boolean(md);
  const hasGetUserMedia = Boolean(md && typeof md.getUserMedia === 'function');
  const hasEnumerateDevices = Boolean(md && typeof md.enumerateDevices === 'function');
  const hasGetDisplayMedia = Boolean(md && typeof md.getDisplayMedia === 'function');
  const hasSelectAudioOutput = Boolean(
    md && typeof (md as MediaDevices & { selectAudioOutput?: unknown }).selectAudioOutput === 'function',
  );
  const hasSetSinkId =
    typeof HTMLMediaElement !== 'undefined' &&
    'setSinkId' in HTMLMediaElement.prototype;

  const hasWebAudio =
    typeof window.AudioContext !== 'undefined' ||
    typeof (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext !== 'undefined';

  const hasMediaRecorder = typeof window.MediaRecorder !== 'undefined';
  const supportedRecorderMimeType = hasMediaRecorder
    ? selectSupportedRecorderMimeType((mime) => window.MediaRecorder.isTypeSupported(mime))
    : null;

  const constraints =
    md && typeof md.getSupportedConstraints === 'function'
      ? md.getSupportedConstraints()
      : {};

  return {
    isSecureContext: env.isSecureContext,
    isInIframe: env.isInIframe,
    hasMediaDevices,
    hasGetUserMedia,
    hasEnumerateDevices,
    hasWebAudio,
    hasMediaRecorder,
    supportedRecorderMimeType,
    hasSelectAudioOutput,
    hasSetSinkId,
    hasGetDisplayMedia,
    supportedConstraints: {
      echoCancellation: Boolean(constraints.echoCancellation),
      noiseSuppression: Boolean(constraints.noiseSuppression),
      autoGainControl: Boolean(constraints.autoGainControl),
      width: Boolean(constraints.width),
      height: Boolean(constraints.height),
      frameRate: Boolean(constraints.frameRate),
    },
    cameraPermission: 'unavailable',
    microphonePermission: 'unavailable',
  };
}

export function useCapabilities() {
  const [capabilities, setCapabilities] = useState<BrowserCapabilities>(detectCapabilitiesSnapshot);

  const refreshPermissions = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) {
      return;
    }

    const queryOne = async (name: 'camera' | 'microphone'): Promise<PermissionQueryState> => {
      try {
        const status = await navigator.permissions.query({ name: name as PermissionName });
        if (status.state === 'granted' || status.state === 'denied' || status.state === 'prompt') {
          return status.state;
        }
        return 'unavailable';
      } catch {
        return 'unavailable';
      }
    };

    const [cam, mic] = await Promise.all([queryOne('camera'), queryOne('microphone')]);
    setCapabilities((prev) => ({
      ...prev,
      cameraPermission: cam,
      microphonePermission: mic,
    }));
  }, []);

  useEffect(() => {
    let active = true;
    const statuses: PermissionStatus[] = [];

    const setup = async () => {
      if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;

      const bind = async (name: 'camera' | 'microphone') => {
        try {
          const permStatus = await navigator.permissions.query({ name: name as PermissionName });
          if (!active) return;
          statuses.push(permStatus);
          const update = () => {
            if (!active) return;
            setCapabilities((prev) => ({
              ...prev,
              [name === 'camera' ? 'cameraPermission' : 'microphonePermission']:
                permStatus.state as PermissionQueryState,
            }));
          };
          update();
          permStatus.addEventListener('change', update);
        } catch {
          // Permissions API for camera/mic is optional across browsers
        }
      };

      await Promise.all([bind('camera'), bind('microphone')]);
    };

    void setup();

    return () => {
      active = false;
      statuses.forEach((s) => {
        s.onchange = null;
      });
    };
  }, []);

  return { capabilities, refreshPermissions };
}
