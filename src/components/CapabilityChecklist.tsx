import { CheckCircle2, Info, MinusCircle, ShieldAlert } from 'lucide-react';
import type { BrowserCapabilities, PermissionQueryState } from '../types/diagnostics';

interface CapabilityChecklistProps {
  capabilities: BrowserCapabilities;
}

function formatPermission(state: PermissionQueryState): string {
  switch (state) {
    case 'granted':
      return 'Allowed';
    case 'denied':
      return 'Blocked';
    case 'prompt':
      return 'Will ask on start';
    case 'unavailable':
      return 'Checked when you start the test';
  }
}

export function CapabilityChecklist({ capabilities }: CapabilityChecklistProps) {
  const items = [
    {
      label: 'Secure Context (HTTPS / localhost)',
      supported: capabilities.isSecureContext,
      statusText: capabilities.isSecureContext ? 'Supported' : 'HTTPS Required',
    },
    {
      label: 'Camera & Microphone API',
      supported: capabilities.hasGetUserMedia,
      statusText: capabilities.hasGetUserMedia ? 'Supported' : 'Not Available',
    },
    {
      label: 'Device Enumeration API',
      supported: capabilities.hasEnumerateDevices,
      statusText: capabilities.hasEnumerateDevices ? 'Supported' : 'Not Available',
    },
    {
      label: 'Web Audio API (Live Mic Meter)',
      supported: capabilities.hasWebAudio,
      statusText: capabilities.hasWebAudio ? 'Supported' : 'Not Available',
    },
    {
      label: 'Voice Recording (MediaRecorder)',
      supported: capabilities.hasMediaRecorder,
      statusText: capabilities.hasMediaRecorder ? 'Supported' : 'Not Available',
    },
    {
      label: 'Speaker Output Selection',
      supported: capabilities.hasSetSinkId || capabilities.hasSelectAudioOutput,
      statusText:
        capabilities.hasSetSinkId || capabilities.hasSelectAudioOutput
          ? 'Supported'
          : 'System Default Only',
    },
    {
      label: 'Screen Sharing (getDisplayMedia)',
      supported: capabilities.hasGetDisplayMedia,
      statusText: capabilities.hasGetDisplayMedia ? 'Supported' : 'Not Available',
    },
  ];

  return (
    <div className="no-print rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-5 space-y-4">
      <div>
        <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
          Browser Compatibility Check
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          API support only confirms browser capabilities, not physical hardware health.
        </p>
      </div>

      {!capabilities.isSecureContext && (
        <div className="rounded-lg border border-red-200 dark:border-red-500/40 bg-red-50 dark:bg-red-950/30 p-3 flex items-start gap-2 text-xs text-red-800 dark:text-red-200">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            This page is not in a secure context. Camera, microphone, and screen sharing require HTTPS or localhost.
          </span>
        </div>
      )}

      {capabilities.isInIframe && (
        <div className="rounded-lg border border-amber-200 dark:border-amber-500/40 bg-amber-50 dark:bg-amber-950/20 p-3 flex items-start gap-2 text-xs text-amber-800 dark:text-amber-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            Running inside an embedded preview frame. If permissions fail automatically, open DeviceCheck directly in a standalone HTTPS tab.
          </span>
        </div>
      )}

      <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
        {items.map((item) => (
          <li key={item.label} className="py-2 flex items-center justify-between gap-3">
            <span className="text-slate-700 dark:text-slate-300">{item.label}</span>
            <span
              className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${
                item.supported
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {item.supported ? (
                <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{item.statusText}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center justify-between gap-2">
          <span>Camera permission status</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {formatPermission(capabilities.cameraPermission)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span>Microphone permission status</span>
          <span className="font-medium text-slate-700 dark:text-slate-300">
            {formatPermission(capabilities.microphonePermission)}
          </span>
        </div>
      </div>
    </div>
  );
}
