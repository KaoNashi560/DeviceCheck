import { Check, Play, RotateCw, Square, Volume2, VolumeX } from 'lucide-react';
import type { MediaDeviceOption, SpeakerTestResult } from '../types/diagnostics';
import { StatusBadge } from './StatusBadge';
import { TroubleshootingCallout } from './TroubleshootingCallout';

interface SpeakerTestPanelProps {
  result: SpeakerTestResult;
  isPlaying: boolean;
  speakers: MediaDeviceOption[];
  selectedSinkId: string;
  hasSetSinkId: boolean;
  hasSelectAudioOutput: boolean;
  onPlay: () => void;
  onStop: () => void;
  onVolumeChange: (v: number) => void;
  onSelectDevice: (deviceId: string, label: string) => void;
  onPromptOutputPicker: () => void;
  onConfirm: (heard: boolean) => void;
  guidedControls?: {
    onBack: () => void;
    onSkip: () => void;
    onNext: () => void;
  };
}

export function SpeakerTestPanel({
  result,
  isPlaying,
  speakers,
  selectedSinkId,
  hasSetSinkId,
  hasSelectAudioOutput,
  onPlay,
  onStop,
  onVolumeChange,
  onSelectDevice,
  onPromptOutputPicker,
  onConfirm,
  guidedControls,
}: SpeakerTestPanelProps) {
  const volumePercent = Math.round(result.volume * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Can you hear this?
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Play a short sound to check whether your speakers or headphones are working.
          </p>
        </div>
        <StatusBadge status={result.status} />
      </div>

      {/* Audio Output Device Routing */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#202A3D]/50 p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
              Audio Output Device
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {hasSetSinkId || hasSelectAudioOutput
                ? `Current output: ${result.outputDeviceLabel}`
                : 'Using browser / system default output.'}
            </p>
          </div>

          {hasSelectAudioOutput && (
            <button
              type="button"
              onClick={onPromptOutputPicker}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#151C2B] hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Choose Speaker Output
            </button>
          )}
        </div>

        {hasSetSinkId && speakers.length > 0 && (
          <div>
            <label htmlFor="speaker-device-select" className="sr-only">
              Select audio output device
            </label>
            <select
              id="speaker-device-select"
              value={selectedSinkId}
              onChange={(e) => {
                const chosen = speakers.find((s) => s.deviceId === e.target.value);
                onSelectDevice(e.target.value, chosen?.label || 'Browser / system default output');
              }}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151C2B] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <option value="">System default output</option>
              {speakers.map((spk) => (
                <option key={spk.deviceId || spk.label} value={spk.deviceId}>
                  {spk.label}
                </option>
              ))}
            </select>
          </div>
        )}

        {!hasSetSinkId && !hasSelectAudioOutput && (
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Your browser does not allow web pages to pick a specific speaker output directly. To change headphones or speakers, select your output in your operating system sound settings.
          </p>
        )}
      </div>

      {/* Main Play Sound & Volume Workspace */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center border transition-colors ${
                isPlaying
                  ? 'bg-indigo-600 border-indigo-500 text-white'
                  : 'bg-slate-100 dark:bg-[#202A3D] border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400'
              }`}
            >
              <Volume2
                className={`w-6 h-6 ${isPlaying ? 'animate-pulse' : ''}`}
                aria-hidden="true"
              />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isPlaying ? 'Playing gentle 3-note chime…' : 'Local Speaker Chime (~1.6s)'}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Generated locally in your browser at a comfortable volume.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!isPlaying ? (
              <button
                type="button"
                onClick={onPlay}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Play Test Sound</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#202A3D] text-slate-800 dark:text-slate-100 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                <Square className="w-4 h-4 fill-current" aria-hidden="true" />
                <span>Stop Sound</span>
              </button>
            )}
          </div>
        </div>

        {/* Volume Slider */}
        <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between text-xs">
            <label
              htmlFor="speaker-volume-slider"
              className="font-medium text-slate-700 dark:text-slate-300"
            >
              Test sound volume
            </label>
            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
              {volumePercent}%
            </span>
          </div>
          <input
            id="speaker-volume-slider"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={result.volume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="w-full accent-indigo-600 dark:accent-indigo-400 cursor-pointer"
          />
        </div>
      </div>

      {/* Explicit Hearing Confirmation */}
      {result.soundPlayed && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#202A3D]/60 px-4 py-3.5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              Did you hear the sound clearly?
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Because browsers cannot verify physical room audio, your confirmation completes this check.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onConfirm(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yes, I Heard It</span>
            </button>
            <button
              type="button"
              onClick={() => onConfirm(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#151C2B] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <VolumeX className="w-3.5 h-3.5" aria-hidden="true" />
              <span>No, I Couldn&apos;t Hear It</span>
            </button>
            <button
              type="button"
              onClick={onPlay}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        </div>
      )}

      {result.error && (
        <TroubleshootingCallout
          advice={result.error}
          onRetry={onPlay}
          retryLabel="Play Sound Again"
        />
      )}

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
              Skip Speaker Test
            </button>
          </div>
          <button
            type="button"
            onClick={guidedControls.onNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <span>Continue to Screen Share</span>
          </button>
        </div>
      )}
    </div>
  );
}
