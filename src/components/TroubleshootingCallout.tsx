import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, RotateCw } from 'lucide-react';
import type { TroubleshootingAdvice } from '../types/diagnostics';

interface TroubleshootingCalloutProps {
  advice: TroubleshootingAdvice;
  onRetry?: () => void;
  retryLabel?: string;
}

export function TroubleshootingCallout({
  advice,
  onRetry,
  retryLabel = 'Retry Test',
}: TroubleshootingCalloutProps) {
  const [showTech, setShowTech] = useState(false);

  return (
    <div
      role="alert"
      className="rounded-xl border border-amber-300/80 dark:border-amber-500/35 bg-amber-50/70 dark:bg-amber-950/20 p-5 space-y-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <AlertTriangle
            className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {advice.title}
            </h4>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              {advice.summary}
            </p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{retryLabel}</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-amber-200/80 dark:border-amber-500/20">
        <div>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
            Possible explanations
          </p>
          <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-disc pl-4">
            {advice.possibleCauses.map((cause) => (
              <li key={cause}>{cause}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-1.5">
            What to try next
          </p>
          <ol className="space-y-1 text-xs text-slate-600 dark:text-slate-300 list-decimal pl-4">
            {advice.steps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </div>
      </div>

      {advice.technicalDetail && (
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setShowTech((v) => !v)}
            aria-expanded={showTech}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-indigo-500 rounded"
          >
            <span>Technical details</span>
            {showTech ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
          {showTech && (
            <p className="mt-2 font-mono text-xs text-slate-600 dark:text-slate-300 bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-2 break-words">
              {advice.technicalDetail}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
