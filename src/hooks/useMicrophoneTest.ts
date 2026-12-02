import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  MicrophoneProcessingOptions,
  MicrophoneSettingsInfo,
  MicrophoneTestResult,
} from '../types/diagnostics';
import {
  classifyAudioActivity,
  computeNormalizedRms,
  selectSupportedRecorderMimeType,
  smoothLevel,
} from '../utils/audioMath';
import { classifyMediaError, detectEnvironment } from '../utils/errorHandling';

const MAX_RECORDING_SECONDS = 10;

interface UseMicrophoneTestOptions {
  supportedConstraints: {
    echoCancellation: boolean;
    noiseSuppression: boolean;
    autoGainControl: boolean;
  };
  onDevicesNeedRefresh?: () => Promise<unknown>;
  onToast?: (toast: {
    title: string;
    description?: string;
    variant: 'info' | 'success' | 'warning' | 'error';
  }) => void;
}

const INITIAL_MIC_RESULT: MicrophoneTestResult = {
  status: 'idle',
  permissionGranted: false,
  streamActive: false,
  signalObserved: false,
  peakLevel: 0,
  activityLevel: 'no-signal',
  recordingSupported:
    typeof window !== 'undefined' && typeof window.MediaRecorder !== 'undefined',
  hasRecording: false,
  playbackConfirmed: null,
  settings: null,
  error: null,
  lastUpdatedAt: null,
};

export function useMicrophoneTest({
  supportedConstraints,
  onDevicesNeedRefresh,
  onToast,
}: UseMicrophoneTestOptions) {
  const [result, setResult] = useState<MicrophoneTestResult>(INITIAL_MIC_RESULT);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [processing, setProcessing] = useState<MicrophoneProcessingOptions>({
    echoCancellation: true,
    noiseSuppression: true,
    autoGainControl: true,
  });

  // Recording state
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSeconds, setRecordingSeconds] = useState<number>(0);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const [recordingError, setRecordingError] = useState<string | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const levelSubscriberRef = useRef<((level: number, waveform: Uint8Array) => void) | null>(null);
  const requestSeqRef = useRef<number>(0);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingUrlRef = useRef<string | null>(null);

  const revokeRecordingUrl = useCallback(() => {
    if (recordingUrlRef.current) {
      URL.revokeObjectURL(recordingUrlRef.current);
      recordingUrlRef.current = null;
    }
    setRecordingUrl(null);
  }, []);

  const stopRecordingInternal = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // Ignore already inactive recorder
      }
    }
    setIsRecording(false);
  }, []);

  const cleanupAudioGraph = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (sourceRef.current) {
      try {
        sourceRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      sourceRef.current = null;
    }
    if (analyserRef.current) {
      try {
        analyserRef.current.disconnect();
      } catch {
        // Ignore disconnect errors
      }
      analyserRef.current = null;
    }
    if (audioCtxRef.current) {
      const ctx = audioCtxRef.current;
      audioCtxRef.current = null;
      if (ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
  }, []);

  const stopMicrophone = useCallback(() => {
    requestSeqRef.current += 1;
    stopRecordingInternal();
    cleanupAudioGraph();
    setResult((prev) => {
      if (prev.status === 'user-confirmed' || prev.status === 'skipped') {
        return { ...prev, streamActive: false };
      }
      return {
        ...prev,
        streamActive: false,
        status: prev.signalObserved ? 'verified' : prev.status === 'active' ? 'idle' : prev.status,
        lastUpdatedAt: Date.now(),
      };
    });
  }, [cleanupAudioGraph, stopRecordingInternal]);

  const startMicrophone = useCallback(
    async (
      overrideDeviceId?: string,
      overrideProcessing?: MicrophoneProcessingOptions,
    ) => {
      const targetDeviceId = overrideDeviceId !== undefined ? overrideDeviceId : selectedDeviceId;
      const targetProc = overrideProcessing ?? processing;

      const env = detectEnvironment();
      if (!env.isSecureContext) {
        const advice = classifyMediaError(
          Object.assign(new Error('Insecure context'), { name: 'SecurityError' }),
          'microphone',
          env,
        );
        setResult((prev) => ({
          ...prev,
          status: 'blocked',
          streamActive: false,
          error: advice,
          lastUpdatedAt: Date.now(),
        }));
        return;
      }

      if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
        const advice = classifyMediaError(
          Object.assign(new Error('getUserMedia unsupported'), { name: 'NotSupportedError' }),
          'microphone',
          env,
        );
        setResult((prev) => ({
          ...prev,
          status: 'unsupported',
          streamActive: false,
          error: advice,
          lastUpdatedAt: Date.now(),
        }));
        return;
      }

      const seq = ++requestSeqRef.current;
      stopRecordingInternal();
      cleanupAudioGraph();

      setResult((prev) => ({
        ...prev,
        status: 'requesting-permission',
        streamActive: false,
        error: null,
        lastUpdatedAt: Date.now(),
      }));

      const audioConstraints: MediaTrackConstraints = {};
      if (targetDeviceId) {
        audioConstraints.deviceId = { exact: targetDeviceId };
      }
      if (supportedConstraints.echoCancellation) {
        audioConstraints.echoCancellation = targetProc.echoCancellation;
      }
      if (supportedConstraints.noiseSuppression) {
        audioConstraints.noiseSuppression = targetProc.noiseSuppression;
      }
      if (supportedConstraints.autoGainControl) {
        audioConstraints.autoGainControl = targetProc.autoGainControl;
      }

      try {
        const nextStream = await navigator.mediaDevices.getUserMedia({
          audio: Object.keys(audioConstraints).length > 0 ? audioConstraints : true,
          video: false,
        });

        if (seq !== requestSeqRef.current) {
          nextStream.getTracks().forEach((t) => t.stop());
          return;
        }

        const audioTrack = nextStream.getAudioTracks()[0];
        if (!audioTrack) {
          nextStream.getTracks().forEach((t) => t.stop());
          throw Object.assign(new Error('No audio track returned'), { name: 'NotFoundError' });
        }

        const trackSettings = audioTrack.getSettings();
        if (trackSettings.deviceId) {
          setSelectedDeviceId(trackSettings.deviceId);
        }

        const settingsInfo: MicrophoneSettingsInfo = {
          deviceLabel: audioTrack.label || 'Connected microphone',
          sampleRate: typeof trackSettings.sampleRate === 'number' ? trackSettings.sampleRate : undefined,
          channelCount:
            typeof trackSettings.channelCount === 'number' ? trackSettings.channelCount : undefined,
          echoCancellation:
            typeof trackSettings.echoCancellation === 'boolean'
              ? trackSettings.echoCancellation
              : undefined,
          noiseSuppression:
            typeof trackSettings.noiseSuppression === 'boolean'
              ? trackSettings.noiseSuppression
              : undefined,
          autoGainControl:
            typeof trackSettings.autoGainControl === 'boolean'
              ? trackSettings.autoGainControl
              : undefined,
        };

        audioTrack.onended = () => {
          if (seq !== requestSeqRef.current) return;
          stopRecordingInternal();
          cleanupAudioGraph();
          const advice = classifyMediaError(
            Object.assign(new Error('Microphone disconnected'), { name: 'AbortError' }),
            'microphone',
            detectEnvironment(),
          );
          setResult((prev) => ({
            ...prev,
            status: 'needs-attention',
            streamActive: false,
            error: {
              ...advice,
              title: 'Microphone disconnected during test',
              summary: 'Your active microphone stream ended. Reconnect or select another microphone.',
            },
            lastUpdatedAt: Date.now(),
          }));
          onToast?.({
            title: 'Microphone disconnected',
            description: 'Audio input stream ended unexpectedly.',
            variant: 'warning',
          });
          void onDevicesNeedRefresh?.();
        };

        streamRef.current = nextStream;

        // Build Web Audio Analyser chain WITHOUT connecting to audioCtx.destination (prevents feedback!)
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) {
          throw Object.assign(new Error('Web Audio API unsupported'), { name: 'NotSupportedError' });
        }

        const ctx = new AudioCtx();
        if (ctx.state === 'suspended') {
          await ctx.resume();
        }
        const source = ctx.createMediaStreamSource(nextStream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);

        audioCtxRef.current = ctx;
        sourceRef.current = source;
        analyserRef.current = analyser;

        const buffer = new Uint8Array(analyser.fftSize);
        let smoothed = 0;
        let peakObserved = 0;
        let lastUiSync = 0;
        let observedSignal = false;

        setResult((prev) => ({
          ...prev,
          status: prev.playbackConfirmed === true ? 'user-confirmed' : 'active',
          permissionGranted: true,
          streamActive: true,
          settings: settingsInfo,
          error: null,
          lastUpdatedAt: Date.now(),
        }));

        const loop = (now: number) => {
          if (!analyserRef.current || seq !== requestSeqRef.current) return;
          analyserRef.current.getByteTimeDomainData(buffer);
          const rawRms = computeNormalizedRms(buffer);
          smoothed = smoothLevel(smoothed, rawRms);
          if (smoothed > peakObserved) {
            peakObserved = smoothed;
          }
          if (smoothed >= 0.045) {
            observedSignal = true;
          }

          // Drive smooth canvas/SVG bars without forcing React rerenders at 60Hz
          levelSubscriberRef.current?.(smoothed, buffer);

          if (now - lastUiSync >= 160) {
            lastUiSync = now;
            const activity = classifyAudioActivity(smoothed);
            setResult((prev) => {
              const nextSignal = prev.signalObserved || observedSignal;
              const nextStatus =
                prev.playbackConfirmed === true
                  ? 'user-confirmed'
                  : nextSignal
                    ? 'verified'
                    : 'active';
              return {
                ...prev,
                status: nextStatus,
                signalObserved: nextSignal,
                peakLevel: Math.max(prev.peakLevel, peakObserved),
                activityLevel: activity,
              };
            });
          }

          rafRef.current = requestAnimationFrame(loop);
        };

        rafRef.current = requestAnimationFrame(loop);
        await onDevicesNeedRefresh?.();
        onToast?.({
          title: 'Microphone enabled',
          description: settingsInfo.deviceLabel,
          variant: 'success',
        });
      } catch (err) {
        if (seq !== requestSeqRef.current) return;
        cleanupAudioGraph();
        const advice = classifyMediaError(err, 'microphone', detectEnvironment());
        const nextStatus =
          advice.category === 'permission-denied' ||
          advice.category === 'insecure-context' ||
          advice.category === 'iframe-restricted'
            ? 'blocked'
            : advice.category === 'unsupported'
              ? 'unsupported'
              : 'error';
        setResult((prev) => ({
          ...prev,
          status: nextStatus,
          permissionGranted: false,
          streamActive: false,
          settings: null,
          error: advice,
          lastUpdatedAt: Date.now(),
        }));
        onToast?.({
          title: advice.title,
          variant: 'error',
        });
      }
    },
    [
      selectedDeviceId,
      processing,
      supportedConstraints,
      stopRecordingInternal,
      cleanupAudioGraph,
      onDevicesNeedRefresh,
      onToast,
    ],
  );

  const startRecording = useCallback(() => {
    if (!streamRef.current) return;
    if (typeof window.MediaRecorder === 'undefined') {
      setRecordingError('Voice recording is not supported in this browser.');
      return;
    }

    setRecordingError(null);
    revokeRecordingUrl();
    recordingChunksRef.current = [];

    try {
      const mimeType = selectSupportedRecorderMimeType((m) => window.MediaRecorder.isTypeSupported(m));
      const recorder = mimeType
        ? new window.MediaRecorder(streamRef.current, { mimeType })
        : new window.MediaRecorder(streamRef.current);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordingChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        setRecordingError('Recording stopped due to a browser MediaRecorder error.');
        stopRecordingInternal();
      };

      recorder.onstop = () => {
        if (recordingTimerRef.current !== null) {
          window.clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setIsRecording(false);
        const chunks = recordingChunksRef.current;
        if (chunks.length === 0) {
          setRecordingError('No audio data was captured during the recording.');
          return;
        }
        const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        recordingUrlRef.current = url;
        setRecordingUrl(url);
        setResult((prev) => ({
          ...prev,
          hasRecording: true,
          playbackConfirmed: null,
          lastUpdatedAt: Date.now(),
        }));
      };

      mediaRecorderRef.current = recorder;
      recorder.start(200);
      setIsRecording(true);
      setRecordingSeconds(0);

      const startedAt = Date.now();
      recordingTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setRecordingSeconds(Math.min(MAX_RECORDING_SECONDS, elapsed));
        if (elapsed >= MAX_RECORDING_SECONDS) {
          stopRecordingInternal();
        }
      }, 250);
    } catch {
      setRecordingError('Could not start voice recording in this browser.');
      setIsRecording(false);
    }
  }, [revokeRecordingUrl, stopRecordingInternal]);

  const stopRecording = useCallback(() => {
    stopRecordingInternal();
  }, [stopRecordingInternal]);

  const deleteRecording = useCallback(() => {
    stopRecordingInternal();
    revokeRecordingUrl();
    recordingChunksRef.current = [];
    setRecordingSeconds(0);
    setRecordingError(null);
    setResult((prev) => ({
      ...prev,
      hasRecording: false,
      playbackConfirmed: null,
      status: prev.signalObserved ? 'verified' : prev.streamActive ? 'active' : 'idle',
      lastUpdatedAt: Date.now(),
    }));
    onToast?.({
      title: 'Recording deleted from memory',
      variant: 'info',
    });
  }, [stopRecordingInternal, revokeRecordingUrl, onToast]);

  const confirmPlayback = useCallback(
    (clearVoice: boolean) => {
      if (clearVoice) {
        setResult((prev) => ({
          ...prev,
          status: 'user-confirmed',
          playbackConfirmed: true,
          error: null,
          lastUpdatedAt: Date.now(),
        }));
        onToast?.({
          title: 'Microphone voice check confirmed',
          variant: 'success',
        });
      } else {
        setResult((prev) => ({
          ...prev,
          status: 'needs-attention',
          playbackConfirmed: false,
          error: {
            category: 'unknown',
            title: 'Microphone recording sounded unclear or quiet',
            summary: 'You reported an issue with the recorded voice playback.',
            possibleCauses: [
              'The wrong microphone (such as a webcam mic instead of a headset) is active.',
              'Microphone input gain in your OS settings is too low.',
              'Background noise suppression or distance from the mic affected clarity.',
            ],
            steps: [
              'Select your preferred headset or external mic from the device dropdown.',
              'Move closer to the microphone and adjust input volume in OS Sound Settings.',
              'Try disabling Noise Suppression or Echo Cancellation below and re-record.',
            ],
          },
          lastUpdatedAt: Date.now(),
        }));
      }
    },
    [onToast],
  );

  const switchDevice = useCallback(
    async (deviceId: string) => {
      setSelectedDeviceId(deviceId);
      if (streamRef.current) {
        await startMicrophone(deviceId, processing);
      }
    },
    [startMicrophone, processing],
  );

  const updateProcessing = useCallback(
    async (next: MicrophoneProcessingOptions) => {
      setProcessing(next);
      if (streamRef.current) {
        await startMicrophone(selectedDeviceId, next);
      }
    },
    [startMicrophone, selectedDeviceId],
  );

  const skipMicrophone = useCallback(() => {
    stopRecordingInternal();
    cleanupAudioGraph();
    revokeRecordingUrl();
    setResult({
      ...INITIAL_MIC_RESULT,
      status: 'skipped',
      lastUpdatedAt: Date.now(),
    });
  }, [stopRecordingInternal, cleanupAudioGraph, revokeRecordingUrl]);

  const resetMicrophone = useCallback(() => {
    requestSeqRef.current += 1;
    stopRecordingInternal();
    cleanupAudioGraph();
    revokeRecordingUrl();
    recordingChunksRef.current = [];
    setRecordingSeconds(0);
    setRecordingError(null);
    setResult(INITIAL_MIC_RESULT);
  }, [stopRecordingInternal, cleanupAudioGraph, revokeRecordingUrl]);

  const registerLevelSubscriber = useCallback(
    (cb: ((level: number, waveform: Uint8Array) => void) | null) => {
      levelSubscriberRef.current = cb;
    },
    [],
  );

  useEffect(() => {
    return () => {
      requestSeqRef.current += 1;
      stopRecordingInternal();
      cleanupAudioGraph();
      revokeRecordingUrl();
    };
  }, [stopRecordingInternal, cleanupAudioGraph, revokeRecordingUrl]);

  return {
    result,
    selectedDeviceId,
    processing,
    isRecording,
    recordingSeconds,
    maxRecordingSeconds: MAX_RECORDING_SECONDS,
    recordingUrl,
    recordingError,
    startMicrophone,
    stopMicrophone,
    switchDevice,
    updateProcessing,
    startRecording,
    stopRecording,
    deleteRecording,
    confirmPlayback,
    skipMicrophone,
    resetMicrophone,
    registerLevelSubscriber,
  };
}
