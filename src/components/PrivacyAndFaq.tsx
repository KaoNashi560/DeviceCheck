import { useState } from 'react';
import { ChevronDown, ChevronUp, Lock, ShieldCheck } from 'lucide-react';

const FAQ_ITEMS = [
  {
    q: 'Is DeviceCheck free?',
    a: 'Yes. DeviceCheck is a free browser-based testing utility with no accounts or subscriptions.',
  },
  {
    q: 'Do I need to install anything?',
    a: 'No. The tool runs completely inside a supported web browser without downloads or plugins.',
  },
  {
    q: 'Does DeviceCheck record my meetings?',
    a: 'No. It does not record meetings. An optional short microphone sample (up to 10 seconds) can be recorded locally in memory only when you explicitly click Record Test.',
  },
  {
    q: 'Is my camera or microphone content uploaded?',
    a: 'No. All video, audio, and screen previews happen locally in your browser. Nothing is sent to a server or persisted between sessions.',
  },
  {
    q: 'Why do I need to allow permissions?',
    a: 'Web browsers require your explicit permission before any website can access camera, microphone, or screen-sharing hardware.',
  },
  {
    q: 'Can I use DeviceCheck on my phone?',
    a: 'Yes, on supported mobile browsers for camera, microphone, and speaker testing. Screen sharing and specific speaker output selection may be unavailable on mobile devices.',
  },
  {
    q: 'Does DeviceCheck guarantee that Zoom or Teams will work?',
    a: 'No. DeviceCheck verifies browser-accessible device behavior, but individual meeting apps may have their own permissions, device settings, or network requirements.',
  },
  {
    q: 'Can DeviceCheck test my internet speed?',
    a: 'No. Internet speed, packet loss, and meeting server latency are outside this browser-only, no-server hardware testing scope.',
  },
];

export function PrivacyAndFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="no-print space-y-12">
      {/* Privacy Architecture Section */}
      <section
        aria-labelledby="privacy-heading"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>Local-Only Privacy Architecture</span>
            </div>
            <h2
              id="privacy-heading"
              className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-50"
            >
              Your hardware tests stay on your device
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Your camera, microphone, and screen tests happen locally in your browser. DeviceCheck does not upload or store your recordings.
            </p>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-4 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Explicit User Initiation</span>
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Your camera, microphone, and screen sharing never activate automatically on page load.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-4 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>In-Memory Recordings Only</span>
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Voice samples are held temporarily in browser memory and immediately revoked on delete, reset, or tab close.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-4 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Zero Server Dependencies</span>
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                No backend API, no database, no accounts, and no diagnostic history stored across sessions.
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 dark:bg-[#202A3D]/60 p-4 space-y-1">
              <p className="font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>One-Click Device Release</span>
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                Use Stop All Devices at any time to terminate every active camera, microphone, and screen stream immediately.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Accordion */}
      <section id="faq" aria-labelledby="faq-heading" className="space-y-5">
        <div>
          <h2
            id="faq-heading"
            className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50"
          >
            Frequently Asked Questions
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Honest answers about how DeviceCheck works and what browser testing covers.
          </p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] overflow-hidden">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q}>
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-[#202A3D]/50 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500"
                >
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.q}
                  </span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                  )}
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
