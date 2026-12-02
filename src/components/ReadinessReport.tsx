import { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  Printer,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {
  CameraTestResult,
  MicrophoneTestResult,
  ReadinessSummaryData,
  ScreenShareTestResult,
  SpeakerTestResult,
} from '../types/diagnostics';
import {
  formatReadinessReportText,
  getCameraSummaryLabel,
  getMicrophoneSummaryLabel,
  getScreenSummaryLabel,
  getSpeakerSummaryLabel,
} from '../utils/readiness';
import { StatusBadge } from './StatusBadge';

interface ReadinessReportProps {
  camera: CameraTestResult;
  mic: MicrophoneTestResult;
  speaker: SpeakerTestResult;
  screen: ScreenShareTestResult;
  summary: ReadinessSummaryData;
  hasActiveMedia: boolean;
  onRetestAll: () => void;
  onResetSession: () => void;
  onNotifyCopied: () => void;
  guidedBack?: () => void;
}

export function ReadinessReport({
  camera,
  mic,
  speaker,
  screen,
  summary,
  hasActiveMedia,
  onRetestAll,
  onResetSession,
  onNotifyCopied,
  guidedBack,
}: ReadinessReportProps) {
  const [copied, setCopied] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const handleCopy = async () => {
    const reportText = formatReadinessReportText(camera, mic, speaker, screen, summary);
    try {
      await navigator.clipboard.writeText(reportText);
      setCopied(true);
      onNotifyCopied();
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback textarea copy when Clipboard API is restricted
      const ta = document.createElement('textarea');
      ta.value = reportText;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      onNotifyCopied();
      window.setTimeout(() => setCopied(false), 2500);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleResetClick = () => {
    if (hasActiveMedia) {
      setConfirmingReset(true);
    } else {
      onResetSession();
    }
  };

  const rows = [
    {
      name: 'Camera',
      status: camera.status,
      detail: getCameraSummaryLabel(camera),
      extra:
        camera.settings?.width && camera.settings?.height
          ? `${camera.settings.width}×${camera.settings.height}`
          : null,
    },
    {
      name: 'Microphone',
      status: mic.status,
      detail: getMicrophoneSummaryLabel(mic),
      extra: mic.signalObserved ? 'Audio input observed' : null,
    },
    {
      name: 'Speakers',
      status: speaker.status,
      detail: getSpeakerSummaryLabel(speaker),
      extra: speaker.outputDeviceLabel,
    },
    {
      name: 'Screen Sharing (Optional)',
      status: screen.status,
      detail: getScreenSummaryLabel(screen),
      extra: screen.captureSupported ? null : 'Not supported in this browser',
    },
  ];

  return (
    <div className="print-break-inside-avoid rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Meeting Readiness Report · {summary.generatedAt.toLocaleString()}
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2.5">
            {summary.overallLevel === 'ready' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
            )}
            <span>{summary.headline}</span>
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {summary.subheadline}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Copy Results</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#202A3D] hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print Results</span>
          </button>

          <button
            type="button"
            onClick={onRetestAll}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#202A3D] hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retest All</span>
          </button>

          <button
            type="button"
            onClick={handleResetClick}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-red-50 dark:hover:bg-red-950/30 hover:border-red-200 dark:hover:border-red-500/40 text-slate-700 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400 text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-500"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Session</span>
          </button>
        </div>
      </div>

      {/* Confirmation Banner for Resetting While Media Is Active */}
      {confirmingReset && (
        <div
          role="dialog"
          aria-label="Confirm session reset"
          className="no-print rounded-lg border border-amber-300 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-xs font-medium text-slate-800 dark:text-slate-100">
            Active camera, microphone, or screen streams are running. Stop all devices and clear results?
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setConfirmingReset(false);
                onResetSession();
              }}
              className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              Stop &amp; Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmingReset(false)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#151C2B] text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Results Table (No raw device IDs, no media previews) */}
      <div className="divide-y divide-slate-200 dark:divide-slate-800">
        {rows.map((row) => {
          const badgeText =
            row.status === 'idle'
              ? 'Not Tested'
              : row.status === 'skipped'
                ? 'Skipped'
                : row.status === 'error'
                  ? 'Issue Detected'
                  : '';
          const showDetail = row.detail !== badgeText;
          return (
            <div
              key={row.name}
              className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {row.name}
                </p>
                {row.extra && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {row.extra}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                {showDetail && (
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {row.detail}
                  </span>
                )}
                <StatusBadge status={row.status} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Issues & Next Steps */}
      {(summary.issues.length > 0 || summary.nextSteps.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-800">
          {summary.issues.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Identified Issues
              </h3>
              <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
                {summary.issues.map((issue) => (
                  <li key={issue}>{issue}</li>
                ))}
              </ul>
            </div>
          )}

          {summary.nextSteps.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Suggested Next Steps
              </h3>
              <ol className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 list-decimal pl-4">
                {summary.nextSteps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
          )}
        </div>
      )}

      <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Results reflect browser-side tests, not guaranteed performance in video meeting applications.
        </p>
        {guidedBack && (
          <button
            type="button"
            onClick={guidedBack}
            className="no-print text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
          >
            Back to Screen Share Step
          </button>
        )}
      </div>
    </div>
  );
}
