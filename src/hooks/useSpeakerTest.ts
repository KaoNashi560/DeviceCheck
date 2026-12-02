import { useCallback, useEffect, useRef, useState } from 'react';
import type { SpeakerTestResult } from '../types/diagnostics';
import { classifyMediaError, detectEnvironment } from '../utils/errorHandling';
import { createChimeWavBlob } from '../utils/soundGenerator';

interface UseSpeakerTestOptions {
  hasSetSinkId: boolean;
  hasSelectAudioOutput: boolean;
  onDevicesNeedRefresh?: () => Promise<unknown>;
  onToast?: (toast: {
    title: string;
    description?: string;
    variant: 'info' | 'success' | 'warning' | 'error';
  }) => void;
}

export function useSpeakerTest({
  hasSetSinkId,
  hasSelectAudioOutput,
  onDevicesNeedRefresh,
  onToast,
}: UseSpeakerTestOptions) {
  const [result, setResult] = useState<SpeakerTestResult>({
    status: 'idle',
    soundPlayed: false,
    userConfirmed: null,
    outputSelectionSupported: hasSetSinkId,
    outputDeviceLabel: 'Browser / system default output',
    volume: 0.65,
    error: null,
    lastUpdatedAt: null,
  });

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [selectedSinkId, setSelectedSinkId] = useState<string>('');

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const wavUrlRef = useRef<string | null>(null);
  const fallbackCtxRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    setResult((prev) => ({
      ...prev,
      outputSelectionSupported: hasSetSinkId,
    }));
  }, [hasSetSinkId]);

  const stopSound = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    if (fallbackCtxRef.current) {
      const ctx = fallbackCtxRef.current;
      fallbackCtxRef.current = null;
      if (ctx.state !== 'closed') {
        void ctx.close().catch(() => {});
      }
    }
    setIsPlaying(false);
  }, []);

  const ensureWavUrl = useCallback(() => {
    if (!wavUrlRef.current) {
      const blob = createChimeWavBlob();
      wavUrlRef.current = URL.createObjectURL(blob);
    }
    return wavUrlRef.current;
  }, []);

  const playTestSound = useCallback(async () => {
    stopSound();
    setResult((prev) => ({
      ...prev,
      status: prev.userConfirmed === true ? 'user-confirmed' : 'testing',
      error: null,
      lastUpdatedAt: Date.now(),
    }));

    try {
      const url = ensureWavUrl();
      const audio = audioElRef.current ?? new Audio();
      audioElRef.current = audio;
      audio.src = url;
      audio.volume = result.volume;

      if (selectedSinkId && 'setSinkId' in audio) {
        const sinkCapable = audio as HTMLAudioElement & {
          setSinkId: (id: string) => Promise<void>;
        };
        await sinkCapable.setSinkId(selectedSinkId);
      }

      audio.onended = () => {
        setIsPlaying(false);
      };
      audio.onpause = () => {
        setIsPlaying(false);
      };
      audio.onerror = () => {
        setIsPlaying(false);
      };

      await audio.play();
      setIsPlaying(true);
      window.setTimeout(() => {
        if (audioElRef.current && (audioElRef.current.paused || audioElRef.current.ended)) {
          setIsPlaying(false);
        }
      }, 1900);
      setResult((prev) => ({
        ...prev,
        status: prev.userConfirmed === true ? 'user-confirmed' : 'testing',
        soundPlayed: true,
        error: null,
        lastUpdatedAt: Date.now(),
      }));
    } catch (err) {
      // If autoplay/playback fails only due to Audio element issue (not NotAllowedError), try WebAudio fallback when default output is used
      const errName =
        err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
      if (!selectedSinkId && errName !== 'NotAllowedError') {
        try {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (AudioCtx) {
            const ctx = new AudioCtx();
            fallbackCtxRef.current = ctx;
            if (ctx.state === 'suspended') {
              await ctx.resume();
            }
            const gain = ctx.createGain();
            gain.gain.setValueAtTime(0.001, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.05, result.volume * 0.25), ctx.currentTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);
            gain.connect(ctx.destination);

            [523.25, 659.25, 783.99].forEach((freq, idx) => {
              const osc = ctx.createOscillator();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(freq, ctx.currentTime + idx * 0.2);
              osc.connect(gain);
              osc.start(ctx.currentTime + idx * 0.2);
              osc.stop(ctx.currentTime + idx * 0.2 + 0.8);
            });

            setIsPlaying(true);
            window.setTimeout(() => setIsPlaying(false), 1450);
            setResult((prev) => ({
              ...prev,
              soundPlayed: true,
              status: prev.userConfirmed === true ? 'user-confirmed' : 'testing',
              error: null,
              lastUpdatedAt: Date.now(),
            }));
            return;
          }
        } catch {
          // Fall through to error handling
        }
      }

      const advice = classifyMediaError(err, 'speakers', detectEnvironment());
      setIsPlaying(false);
      setResult((prev) => ({
        ...prev,
        status: 'error',
        error: advice,
        lastUpdatedAt: Date.now(),
      }));
      onToast?.({
        title: advice.title,
        variant: 'error',
      });
    }
  }, [stopSound, ensureWavUrl, result.volume, selectedSinkId, onToast]);

  const setVolume = useCallback((volume: number) => {
    const clamped = Math.max(0, Math.min(1, volume));
    if (audioElRef.current) {
      audioElRef.current.volume = clamped;
    }
    setResult((prev) => ({ ...prev, volume: clamped }));
  }, []);

  const selectOutputDevice = useCallback(
    async (deviceId: string, label: string) => {
      setSelectedSinkId(deviceId);
      setResult((prev) => ({
        ...prev,
        outputDeviceLabel: label || 'Browser / system default output',
      }));
      if (audioElRef.current && 'setSinkId' in audioElRef.current && deviceId) {
        try {
          const sinkCapable = audioElRef.current as HTMLAudioElement & {
            setSinkId: (id: string) => Promise<void>;
          };
          await sinkCapable.setSinkId(deviceId);
        } catch (err) {
          const advice = classifyMediaError(err, 'speakers', detectEnvironment());
          setResult((prev) => ({ ...prev, error: advice }));
        }
      }
    },
    [],
  );

  const promptOutputPicker = useCallback(async () => {
    if (!hasSelectAudioOutput) return;
    try {
      const md = navigator.mediaDevices as MediaDevices & {
        selectAudioOutput: () => Promise<MediaDeviceInfo>;
      };
      const chosen = await md.selectAudioOutput();
      if (chosen) {
        await selectOutputDevice(chosen.deviceId, chosen.label || 'Selected speaker output');
        await onDevicesNeedRefresh?.();
        onToast?.({
          title: 'Speaker output updated',
          description: chosen.label || 'Selected speaker output',
          variant: 'info',
        });
      }
    } catch (err) {
      const errName =
        err && typeof err === 'object' && 'name' in err ? String((err as { name: unknown }).name) : '';
      if (errName === 'NotAllowedError') {
        // User dismissed output picker
        return;
      }
      const advice = classifyMediaError(err, 'speakers', detectEnvironment());
      setResult((prev) => ({ ...prev, error: advice }));
    }
  }, [hasSelectAudioOutput, selectOutputDevice, onDevicesNeedRefresh, onToast]);

  const confirmHeard = useCallback(
    (heard: boolean) => {
      stopSound();
      if (heard) {
        setResult((prev) => ({
          ...prev,
          status: 'user-confirmed',
          userConfirmed: true,
          error: null,
          lastUpdatedAt: Date.now(),
        }));
        onToast?.({
          title: 'Speaker test confirmed',
          variant: 'success',
        });
      } else {
        setResult((prev) => ({
          ...prev,
          status: 'needs-attention',
          userConfirmed: false,
          error: {
            category: 'unknown',
            title: 'Test sound was not heard',
            summary: 'Audio playback started in the browser, but you could not hear it.',
            possibleCauses: [
              'Your device volume is muted or turned down.',
              'The browser tab is muted.',
              'Audio is routing to a disconnected Bluetooth headset, monitor, or wrong output device.',
            ],
            steps: [
              'Check your computer or phone volume slider and mute button.',
              'Verify your browser tab does not show a muted speaker icon.',
              'Disconnect unused Bluetooth audio devices or switch your system sound output.',
            ],
          },
          lastUpdatedAt: Date.now(),
        }));
      }
    },
    [onToast],
  );

  const skipSpeakers = useCallback(() => {
    stopSound();
    setResult((prev) => ({
      ...prev,
      status: 'skipped',
      userConfirmed: null,
      error: null,
      lastUpdatedAt: Date.now(),
    }));
  }, [stopSound]);

  const resetSpeakers = useCallback(() => {
    stopSound();
    setSelectedSinkId('');
    setResult((prev) => ({
      status: 'idle',
      soundPlayed: false,
      userConfirmed: null,
      outputSelectionSupported: hasSetSinkId,
      outputDeviceLabel: 'Browser / system default output',
      volume: prev.volume,
      error: null,
      lastUpdatedAt: null,
    }));
  }, [stopSound, hasSetSinkId]);

  useEffect(() => {
    return () => {
      stopSound();
      if (wavUrlRef.current) {
        URL.revokeObjectURL(wavUrlRef.current);
        wavUrlRef.current = null;
      }
    };
  }, [stopSound]);

  return {
    result,
    isPlaying,
    selectedSinkId,
    playTestSound,
    stopSound,
    setVolume,
    selectOutputDevice,
    promptOutputPicker,
    confirmHeard,
    skipSpeakers,
    resetSpeakers,
  };
}
