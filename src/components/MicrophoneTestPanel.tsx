import { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
  Square,
  ThumbsDown,
  Trash2,
} from 'lucide-react';
import type {
  MediaDeviceOption,
  MicrophoneProcessingOptions,
  MicrophoneTestResult,
} from '../types/diagnostics';
import { formatDurationSeconds, getAudioActivityLabel } from '../utils/audioMath';
import { StatusBadge } from './StatusBadge';
import { TroubleshootingCallout } from './TroubleshootingCallout';

interface MicrophoneTestPanelProps {
  result: MicrophoneTestResult;
  microphones: MediaDeviceOption[];
  selectedDeviceId: string;
  processing: MicrophoneProcessingOptions;
  supportedConstraints: {
    echoCancellation: boolean;
    noiseSuppression: boolean;
    autoGainControl: boolean;
  };
  isRecording: boolean;
  recordingSeconds: number;
  maxRecordingSeconds: number;
  recordingUrl: string | null;
  recordingError: string | null;
  onStart: () => void;
  onStop: () => void;
  onSelectDevice: (deviceId: string) => void;
  onUpdateProcessing: (next: MicrophoneProcessingOptions) => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onDeleteRecording: () => void;
  onConfirmPlayback: (clearVoice: boolean) => void;
  registerLevelSubscriber: (cb: ((level: number, waveform: Uint8Array) => void) | null) => void;
  guidedControls?: {
    onBack: () => void;
    onSkip: () => void;
    onNext: () => void;
  };
}

const BAR_COUNT = 28;

export function MicrophoneTestPanel({
  result,
  microphones,
  selectedDeviceId,
  processing,
  supportedConstraints,
  isRecording,
  recordingSeconds,
  maxRecordingSeconds,
  recordingUrl,
  recordingError,
  onStart,
  onStop,
  onSelectDevice,
  onUpdateProcessing,
  onStartRecording,
  onStopRecording,
  onDeleteRecording,
  onConfirmPlayback,
  registerLevelSubscriber,
  guidedControls,
}: MicrophoneTestPanelProps) {
  const barRefs = useRef<(HTMLDivElement | null)[]>([]);
  const meterFillRef = useRef<HTMLDivElement | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (!result.streamActive) {
      barRefs.current.forEach((bar) => {
        if (bar) {
          bar.style.transform = 'scaleY(0.12)';
          bar.style.opacity = '0.35';
        }
      });
      if (meterFillRef.current) {
        meterFillRef.current.style.transform = 'scaleX(0)';
      }
      registerLevelSubscriber(null);
      return;
    }

    registerLevelSubscriber((level, waveform) => {
      if (meterFillRef.current) {
        meterFillRef.current.style.transform = `scaleX(${Math.min(1, Math.max(0.02, level))})`;
      }

      const step = Math.max(1, Math.floor(waveform.length / BAR_COUNT));
      for (let i = 0; i < BAR_COUNT; i += 1) {
        const bar = barRefs.current[i];
        if (!bar) continue;
        const sampleIdx = Math.min(waveform.length - 1, i * step);
        const sampleDelta = Math.abs(waveform[sampleIdx] - 128) / 128;
        // Blend per-bin time-domain displacement with smoothed RMS for natural organic motion
        const centerWeight = 1 - Math.abs(i - (BAR_COUNT - 1) / 2) / (BAR_COUNT * 0.75);
        const heightRatio = Math.min(
          1,
          Math.max(0.1, level * 0.85 * centerWeight + sampleDelta * 1.15),
        );
        bar.style.transform = `scaleY(${heightRatio.toFixed(3)})`;
        bar.style.opacity = heightRatio > 0.2 ? '1' : '0.6';
      }
    });

    return () => {
      registerLevelSubscriber(null);
    };
  }, [result.streamActive, registerLevelSubscriber]);

  const isRequesting = result.status === 'requesting-permission';
  const activityText = getAudioActivityLabel(result.activityLevel);
  const anyProcessingSupported =
    supportedConstraints.echoCancellation ||
    supportedConstraints.noiseSuppression ||
    supportedConstraints.autoGainControl;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Microphone Test
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {result.streamActive
              ? 'Say a few words and watch the bars move. Optionally record a short voice sample.'
              : 'Enable your microphone to verify live input activity and record a private playback sample.'}
          </p>
        </div>
        <StatusBadge status={result.status} />
      </div>

      {/* Selector & Enable/Disable */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-7">
          <label
            htmlFor="microphone-device-select"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
          >
            Microphone device
          </label>
          <select
            id="microphone-device-select"
            value={selectedDeviceId}
            onChange={(e) => onSelectDevice(e.target.value)}
            disabled={microphones.length === 0 && !result.streamActive}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#202A3D] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:opacity-60"
          >
            {microphones.length === 0 ? (
              <option value="">Default microphone (detected after permission)</option>
            ) : (
              microphones.map((mic) => (
                <option key={mic.deviceId || mic.label} value={mic.deviceId}>
                  {mic.label}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="sm:col-span-5 flex sm:justify-end">
          {!result.streamActive ? (
            <button
              type="button"
              onClick={onStart}
              disabled={isRequesting}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              {isRequesting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Requesting Access…</span>
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span>Enable Microphone</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#202A3D] hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <MicOff className="w-4 h-4" aria-hidden="true" />
              <span>Disable Microphone</span>
            </button>
          )}
        </div>
      </div>

      {/* Live Waveform Visualizer & Input Meter */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1424] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            Microphone Input Level
          </span>
          <span
            aria-live="polite"
            className={`text-xs font-medium ${
              !result.streamActive
                ? 'text-slate-500 dark:text-slate-400'
                : result.activityLevel === 'strong' || result.activityLevel === 'detected'
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : result.activityLevel === 'low'
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {result.streamActive ? activityText : 'Microphone inactive'}
          </span>
        </div>

        {/* 28-bar reactive waveform */}
        <div
          aria-hidden="true"
          className="h-24 flex items-center justify-between gap-1 sm:gap-1.5 px-1"
        >
          {Array.from({ length: BAR_COUNT }).map((_, index) => (
            <div
              key={index}
              ref={(el) => {
                barRefs.current[index] = el;
              }}
              style={{ transform: 'scaleY(0.12)', opacity: 0.35 }}
              className={`flex-1 h-full origin-center rounded-full transition-colors duration-150 ${
                result.streamActive
                  ? index % 3 === 0
                    ? 'bg-cyan-500 dark:bg-cyan-400'
                    : 'bg-indigo-600 dark:bg-indigo-400'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Linear digital level bar */}
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
            <div
              ref={meterFillRef}
              style={{ transform: 'scaleX(0)' }}
              className="h-full w-full origin-left bg-gradient-to-r from-indigo-500 via-cyan-500 to-emerald-500 transition-colors"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>
              {result.streamActive
                ? result.signalObserved
                  ? 'Your microphone is picking up sound.'
                  : "We're not detecting much sound yet. Try speaking closer to your microphone or selecting another device."
                : 'Enable your microphone to see real-time signal activity (not routed to speakers to prevent echo).'}
            </span>
          </div>
        </div>
      </div>

      {/* Optional 10-second Voice Recording & Playback */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Optional Voice Sample (Max {maxRecordingSeconds}s)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Record a quick phrase and play it back to verify clarity. Stays in browser memory only.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {isRecording && (
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-red-600 dark:text-red-400 tabular-nums">
                <span className="w-2 h-2 rounded-full bg-red-600 dark:bg-red-400 animate-pulse" aria-hidden="true" />
                <span>
                  {formatDurationSeconds(recordingSeconds)} / {formatDurationSeconds(maxRecordingSeconds)}
                </span>
              </span>
            )}

            {!isRecording ? (
              <button
                type="button"
                onClick={onStartRecording}
                disabled={!result.streamActive || !result.recordingSupported}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#202A3D] hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                {recordingUrl ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5 text-red-500" aria-hidden="true" />
                    <span>Re-record</span>
                  </>
                ) : (
                  <>
                    <Circle className="w-3.5 h-3.5 fill-red-500 text-red-500" aria-hidden="true" />
                    <span>Record Test</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onStopRecording}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-500"
              >
                <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>Stop Recording</span>
              </button>
            )}
          </div>
        </div>

        {!result.recordingSupported && (
          <p className="text-xs text-amber-700 dark:text-amber-400">
            Voice recording is unavailable in this browser, though the live input meter above still works.
          </p>
        )}

        {recordingError && (
          <p className="text-xs text-red-600 dark:text-red-400">{recordingError}</p>
        )}

        {recordingUrl && (
          <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              <audio
                controls
                src={recordingUrl}
                aria-label="Recorded microphone sample playback"
                className="flex-1 min-w-[220px] h-10"
              />
              <button
                type="button"
                onClick={onDeleteRecording}
                aria-label="Delete recorded sample"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 dark:bg-[#202A3D]/70 px-3.5 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Could you hear your voice clearly?
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Play your recording to check how your voice sounds.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onConfirmPlayback(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Yes, Sounds Clear</span>
                </button>
                <button
                  type="button"
                  onClick={() => onConfirmPlayback(false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#151C2B] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>No, There&apos;s a Problem</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {result.error && (
        <TroubleshootingCallout
          advice={result.error}
          onRetry={onStart}
          retryLabel="Retry Microphone"
        />
      )}

      {/* Collapsible Audio Processing & Technical Details */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 rounded"
        >
          <span>Microphone settings &amp; audio processing</span>
          {showAdvanced ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {showAdvanced && (
          <div className="mt-3 space-y-3">
            {anyProcessingSupported && (
              <div className="flex flex-wrap gap-4 rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-3">
                {supportedConstraints.echoCancellation && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={processing.echoCancellation}
                      onChange={(e) =>
                        onUpdateProcessing({ ...processing, echoCancellation: e.target.checked })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Echo cancellation</span>
                  </label>
                )}
                {supportedConstraints.noiseSuppression && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={processing.noiseSuppression}
                      onChange={(e) =>
                        onUpdateProcessing({ ...processing, noiseSuppression: e.target.checked })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Noise suppression</span>
                  </label>
                )}
                {supportedConstraints.autoGainControl && (
                  <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={processing.autoGainControl}
                      onChange={(e) =>
                        onUpdateProcessing({ ...processing, autoGainControl: e.target.checked })
                      }
                      className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                    />
                    <span>Auto gain control</span>
                  </label>
                )}
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-3">
                <dt className="text-slate-500 dark:text-slate-400">Active microphone</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                  {result.settings?.deviceLabel ?? 'Not active yet'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-3">
                <dt className="text-slate-500 dark:text-slate-400">Reported sample rate</dt>
                <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {result.settings?.sampleRate ? `${result.settings.sampleRate} Hz` : 'Not reported'}
                </dd>
              </div>
              <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-3">
                <dt className="text-slate-500 dark:text-slate-400">Confirmed browser processing</dt>
                <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                  {result.settings
                    ? [
                        result.settings.echoCancellation ? 'EC' : null,
                        result.settings.noiseSuppression ? 'NS' : null,
                        result.settings.autoGainControl ? 'AGC' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ') || 'None confirmed'
                    : 'Not active'}
                </dd>
              </div>
            </dl>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Note: Third-party meeting apps may apply their own audio processing settings independently of your browser.
            </p>
          </div>
        )}
      </div>

      {guidedControls && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={guidedControls.onBack}
              className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-2 py-1.5 rounded"
            >
              Back
            </button>
            <button
              type="button"
              onClick={guidedControls.onSkip}
              className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1.5 rounded"
            >
              Skip Microphone Test
            </button>
          </div>
          <button
            type="button"
            onClick={guidedControls.onNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <span>Continue to Speakers</span>
          </button>
        </div>
      )}
    </div>
  );
}
