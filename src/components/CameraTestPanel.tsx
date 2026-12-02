import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Check,
  ChevronDown,
  ChevronUp,
  FlipHorizontal2,
  Loader2,
  ThumbsDown,
  Video,
} from 'lucide-react';
import type {
  CameraTestResult,
  MediaDeviceOption,
  ResolutionPreference,
} from '../types/diagnostics';
import { StatusBadge } from './StatusBadge';
import { TroubleshootingCallout } from './TroubleshootingCallout';

interface CameraTestPanelProps {
  result: CameraTestResult;
  cameras: MediaDeviceOption[];
  selectedDeviceId: string;
  resolution: ResolutionPreference;
  mirrored: boolean;
  isActive: boolean;
  playbackError: string | null;
  supportedConstraints: {
    width: boolean;
    height: boolean;
    frameRate: boolean;
  };
  onStart: () => void;
  onStop: () => void;
  onSelectDevice: (deviceId: string) => void;
  onChangeResolution: (res: ResolutionPreference) => void;
  onToggleMirror: (mirrored: boolean) => void;
  onAttachVideo: (el: HTMLVideoElement | null) => void;
  onConfirm: (looksGood: boolean) => void;
  guidedControls?: {
    onSkip: () => void;
    onNext: () => void;
    nextLabel?: string;
  };
}

export function CameraTestPanel({
  result,
  cameras,
  selectedDeviceId,
  resolution,
  mirrored,
  isActive,
  playbackError,
  onStart,
  onStop,
  onSelectDevice,
  onChangeResolution,
  onToggleMirror,
  onAttachVideo,
  onConfirm,
  guidedControls,
}: CameraTestPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  useEffect(() => {
    onAttachVideo(videoRef.current);
  }, [onAttachVideo, isActive]);

  const isRequesting = result.status === 'requesting-permission';
  const resolutionChoices: { id: ResolutionPreference; label: string }[] = [
    { id: 'auto', label: 'Automatic' },
    { id: '720p', label: '720p HD' },
    { id: '1080p', label: '1080p Full HD' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Camera Test
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            {isActive
              ? 'Your camera is displaying live video. Confirm you can see yourself clearly.'
              : "Click Enable Camera and allow browser access when prompted to preview your webcam."}
          </p>
        </div>
        <StatusBadge status={result.status} />
      </div>

      {/* Device Controls Row */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-6">
          <label
            htmlFor="camera-device-select"
            className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
          >
            Camera device
          </label>
          <select
            id="camera-device-select"
            value={selectedDeviceId}
            onChange={(e) => onSelectDevice(e.target.value)}
            disabled={cameras.length === 0 && !isActive}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#202A3D] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:opacity-60"
          >
            {cameras.length === 0 ? (
              <option value="">Default camera (detected after permission)</option>
            ) : (
              cameras.map((cam) => (
                <option key={cam.deviceId || cam.label} value={cam.deviceId}>
                  {cam.label}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="sm:col-span-6 flex flex-wrap items-center gap-2 sm:justify-end">
          {!isActive ? (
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
                  <Camera className="w-4 h-4" aria-hidden="true" />
                  <span>Enable Camera</span>
                </>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#202A3D] hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <CameraOff className="w-4 h-4" aria-hidden="true" />
              <span>Disable Camera</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onToggleMirror(!mirrored)}
            aria-pressed={mirrored}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500 ${
              mirrored
                ? 'border-indigo-300 dark:border-indigo-500/50 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#202A3D] text-slate-700 dark:text-slate-300'
            }`}
          >
            <FlipHorizontal2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mirror Preview</span>
          </button>
        </div>
      </div>

      {/* Video Preview Frame */}
      <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-video flex items-center justify-center">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          aria-label="Live webcam preview"
          className={`w-full h-full object-cover transition-opacity duration-200 ${
            isActive ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0'
          } ${mirrored ? 'scale-x-[-1]' : ''}`}
        />

        {!isActive && (
          <div className="text-center px-6 py-10 max-w-sm">
            <div className="mx-auto w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-3">
              {isRequesting ? (
                <Loader2 className="w-6 h-6 text-indigo-400 animate-spin" aria-hidden="true" />
              ) : (
                <Video className="w-6 h-6 text-slate-400" aria-hidden="true" />
              )}
            </div>
            <p className="text-sm font-medium text-slate-100">
              {isRequesting ? 'Waiting for camera permission' : 'Camera preview is off'}
            </p>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              {isRequesting
                ? 'Check your browser prompt near the address bar and choose Allow.'
                : 'Your webcam stays off until you click Enable Camera. Video stays locally on your device.'}
            </p>
          </div>
        )}

        {isActive && result.settings?.width && result.settings?.height && (
          <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/75 text-[11px] font-mono tabular-nums text-slate-100 backdrop-blur-sm">
            {result.settings.width}×{result.settings.height}
            {result.settings.measuredPreviewFps
              ? ` · ~${result.settings.measuredPreviewFps} fps preview`
              : result.settings.reportedFrameRate
                ? ` · ${result.settings.reportedFrameRate} fps`
                : ''}
          </div>
        )}
      </div>

      {playbackError && (
        <p className="text-xs text-amber-600 dark:text-amber-400">{playbackError}</p>
      )}

      {/* Resolution Preferences + Mirror Clarification */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
            Resolution preference:
          </span>
          <div
            role="group"
            aria-label="Camera resolution preference"
            className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 dark:bg-[#202A3D] border border-slate-200 dark:border-slate-700"
          >
            {resolutionChoices.map((choice) => (
              <button
                key={choice.id}
                type="button"
                onClick={() => onChangeResolution(choice.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  resolution === choice.id
                    ? 'bg-white dark:bg-[#151C2B] text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Mirroring adjusts your preview only; meeting participants see unmirrored video.
        </p>
      </div>

      {/* Confirmation Prompt when Stream Verified */}
      {isActive && result.previewLoaded && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#202A3D]/60 px-4 py-3.5">
          <div>
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {result.userConfirmed === true
                ? 'Camera check confirmed'
                : 'Can you see yourself clearly?'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Confirm your video looks bright, sharp, and oriented properly.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onConfirm(true)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                result.userConfirmed === true
                  ? 'bg-emerald-600 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
              }`}
            >
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Yes, Looks Good</span>
            </button>
            <button
              type="button"
              onClick={() => onConfirm(false)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#151C2B] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
            >
              <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Something&apos;s Wrong</span>
            </button>
          </div>
        </div>
      )}

      {/* Error / Troubleshooting */}
      {result.error && (
        <TroubleshootingCallout
          advice={result.error}
          onRetry={onStart}
          retryLabel="Retry Camera"
        />
      )}

      {/* Collapsible Technical Device Settings */}
      <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          aria-expanded={showDetails}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 rounded"
        >
          <span>Camera technical details</span>
          {showDetails ? (
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
          )}
        </button>

        {showDetails && (
          <dl className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-3">
              <dt className="text-slate-500 dark:text-slate-400">Active camera</dt>
              <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                {result.settings?.deviceLabel ?? 'Not active yet'}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-3">
              <dt className="text-slate-500 dark:text-slate-400">Reported resolution</dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                {result.settings?.width && result.settings?.height
                  ? `${result.settings.width} × ${result.settings.height}`
                  : 'Unavailable'}
              </dd>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-3">
              <dt className="text-slate-500 dark:text-slate-400">Frame rate (reported / preview)</dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                {result.settings?.reportedFrameRate
                  ? `${result.settings.reportedFrameRate} fps`
                  : 'Not reported'}
                {result.settings?.measuredPreviewFps
                  ? ` / ~${result.settings.measuredPreviewFps} fps`
                  : ''}
              </dd>
            </div>
          </dl>
        )}
      </div>

      {/* Guided Step Footer */}
      {guidedControls && (
        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={guidedControls.onSkip}
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 px-2 py-1.5 rounded focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            Skip Camera Test
          </button>
          <button
            type="button"
            onClick={guidedControls.onNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <span>{guidedControls.nextLabel ?? 'Continue to Microphone'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
