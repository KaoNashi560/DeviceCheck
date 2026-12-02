import { useEffect, useRef } from 'react';
import {
  Check,
  Loader2,
  Monitor,
  MonitorOff,
  ShieldCheck,
  ThumbsDown,
} from 'lucide-react';
import type { ScreenShareTestResult } from '../types/diagnostics';
import { StatusBadge } from './StatusBadge';
import { TroubleshootingCallout } from './TroubleshootingCallout';

interface ScreenShareTestPanelProps {
  result: ScreenShareTestResult;
  isActive: boolean;
  onStart: () => void;
  onStop: () => void;
  onAttachVideo: (el: HTMLVideoElement | null) => void;
  onConfirm: (looksGood: boolean) => void;
  guidedControls?: {
    onBack: () => void;
    onSkip: () => void;
    onNext: () => void;
  };
}

export function ScreenShareTestPanel({
  result,
  isActive,
  onStart,
  onStop,
  onAttachVideo,
  onConfirm,
  guidedControls,
}: ScreenShareTestPanelProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    onAttachVideo(videoRef.current);
  }, [onAttachVideo, isActive]);

  const isRequesting = result.status === 'requesting-permission';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-50">
            Check Screen Sharing <span className="text-sm font-normal text-slate-500 dark:text-slate-400">(Optional)</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Make sure your browser can share a screen, window, or tab before your meeting.
          </p>
        </div>
        <StatusBadge status={result.status} />
      </div>

      {/* Privacy Clarification */}
      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#202A3D]/50 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          This is only a local preview. Your screen is not being shared with anyone or recorded through DeviceCheck.
        </span>
      </div>

      {!result.captureSupported ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#202A3D]/40 p-5 text-sm text-slate-700 dark:text-slate-300 space-y-2">
          <p className="font-semibold text-slate-900 dark:text-slate-100">
            Screen sharing is unavailable in this browser
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Most mobile browsers and certain embedded views do not support <code className="font-mono">getDisplayMedia()</code>. Screen sharing is optional and does not prevent completing your camera, microphone, and speaker check.
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            {!isActive ? (
              <button
                type="button"
                onClick={onStart}
                disabled={isRequesting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 disabled:opacity-60 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                {isRequesting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Waiting for Selection…</span>
                  </>
                ) : (
                  <>
                    <Monitor className="w-4 h-4" aria-hidden="true" />
                    <span>Test Screen Sharing</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#202A3D] hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                <MonitorOff className="w-4 h-4" aria-hidden="true" />
                <span>Stop Sharing</span>
              </button>
            )}
          </div>

          <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 aspect-video flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              aria-label="Local screen sharing preview"
              className={`w-full h-full object-contain ${
                isActive ? 'opacity-100' : 'opacity-0 pointer-events-none absolute inset-0'
              }`}
            />

            {!isActive && (
              <div className="text-center px-6 py-10 max-w-sm">
                <div className="mx-auto w-12 h-12 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center mb-3">
                  <Monitor className="w-6 h-6 text-slate-400" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-slate-100">
                  No screen preview active
                </p>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Click Test Screen Sharing to choose a window, browser tab, or monitor using your browser&apos;s native picker.
                </p>
              </div>
            )}
          </div>

          {isActive && result.previewDisplayed && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#202A3D]/60 px-4 py-3.5">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  Is the selected screen or window visible?
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Tip: avoid selecting the DeviceCheck tab itself to prevent a mirror-hall effect.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onConfirm(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Yes, Looks Good</span>
                </button>
                <button
                  type="button"
                  onClick={() => onConfirm(false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#151C2B] hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                >
                  <ThumbsDown className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Something&apos;s Wrong</span>
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {result.error && (
        <TroubleshootingCallout
          advice={result.error}
          onRetry={onStart}
          retryLabel="Retry Screen Sharing"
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
              Skip Screen Share
            </button>
          </div>
          <button
            type="button"
            onClick={guidedControls.onNext}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 dark:bg-slate-100 hover:bg-slate-800 dark:hover:bg-white text-white dark:text-slate-900 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <span>View Readiness Summary</span>
          </button>
        </div>
      )}
    </div>
  );
}
