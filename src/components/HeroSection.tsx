import { ArrowRight, Play, ShieldCheck } from 'lucide-react';

interface HeroSectionProps {
  onStartGuided: () => void;
  onStartQuick: () => void;
}

export function HeroSection({ onStartGuided, onStartQuick }: HeroSectionProps) {
  return (
    <section
      id="top"
      className="no-print border-b border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-[#0D1424]/70"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-indigo-600 dark:text-indigo-400">
              YOUR PRE-MEETING TECH CHECK
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.12] text-balance">
              Ready for your next meeting?
            </h1>

            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
              Test your camera, microphone, speakers, and screen sharing in minutes — before the meeting starts.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onStartGuided}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500"
              >
                <Play className="w-4 h-4" aria-hidden="true" />
                <span>Start Device Check</span>
              </button>

              <button
                type="button"
                onClick={onStartQuick}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#151C2B] hover:bg-slate-50 dark:hover:bg-[#202A3D] text-slate-800 dark:text-slate-100 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
              >
                <span>Quick Test</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-2 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>No Sign-Up</span>
              </span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">Browser-Based Testing</span>
              <span className="hidden sm:inline" aria-hidden="true">·</span>
              <span className="whitespace-nowrap">No Recordings Uploaded</span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div
              aria-hidden="true"
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#151C2B] p-5"
            >
              <svg
                viewBox="0 0 420 210"
                className="w-full h-auto"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Connecting diagnostic lines */}
                <path
                  d="M126 76H192M232 76H294M212 108V142"
                  className="stroke-slate-300 dark:stroke-slate-700"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />

                {/* Left node: Webcam outline */}
                <rect
                  x="20"
                  y="32"
                  width="106"
                  height="88"
                  rx="10"
                  className="fill-white dark:fill-[#202A3D] stroke-slate-200 dark:stroke-slate-700"
                  strokeWidth="1.5"
                />
                <circle
                  cx="73"
                  cy="70"
                  r="19"
                  className="stroke-indigo-500 dark:stroke-indigo-400"
                  strokeWidth="1.8"
                />
                <circle
                  cx="73"
                  cy="70"
                  r="7"
                  className="fill-cyan-500/25 stroke-cyan-500 dark:stroke-cyan-400"
                  strokeWidth="1.5"
                />
                <rect x="46" y="102" width="54" height="5" rx="2.5" className="fill-slate-200 dark:fill-slate-600" />

                {/* Center node: Check hub */}
                <rect
                  x="192"
                  y="56"
                  width="40"
                  height="40"
                  rx="10"
                  className="fill-indigo-600 dark:fill-indigo-500"
                />
                <path
                  d="M204 76.5L209.5 82L221 70.5"
                  stroke="white"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Right node: Audio Waveform */}
                <rect
                  x="294"
                  y="32"
                  width="106"
                  height="88"
                  rx="10"
                  className="fill-white dark:fill-[#202A3D] stroke-slate-200 dark:stroke-slate-700"
                  strokeWidth="1.5"
                />
                <rect x="313" y="68" width="5" height="18" rx="2.5" className="fill-indigo-400/70" />
                <rect x="324" y="56" width="5" height="42" rx="2.5" className="fill-indigo-500" />
                <rect x="335" y="48" width="5" height="58" rx="2.5" className="fill-cyan-500 dark:fill-cyan-400" />
                <rect x="346" y="60" width="5" height="34" rx="2.5" className="fill-indigo-500" />
                <rect x="357" y="52" width="5" height="50" rx="2.5" className="fill-cyan-500/80 dark:fill-cyan-400/80" />
                <rect x="368" y="64" width="5" height="26" rx="2.5" className="fill-indigo-400/70" />
                <rect x="379" y="71" width="5" height="12" rx="2.5" className="fill-slate-300 dark:fill-slate-600" />

                {/* Bottom node: Speaker & Screen readiness strip */}
                <rect
                  x="84"
                  y="142"
                  width="252"
                  height="44"
                  rx="10"
                  className="fill-white dark:fill-[#202A3D] stroke-slate-200 dark:stroke-slate-700"
                  strokeWidth="1.5"
                />
                <circle cx="108" cy="164" r="7" className="fill-emerald-500/20 stroke-emerald-500" strokeWidth="1.5" />
                <path d="M105 164L107.2 166.2L111.5 161.8" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="124" y="161" width="56" height="6" rx="3" className="fill-slate-300 dark:fill-slate-600" />

                <circle cx="204" cy="164" r="7" className="fill-emerald-500/20 stroke-emerald-500" strokeWidth="1.5" />
                <path d="M201 164L203.2 166.2L207.5 161.8" className="stroke-emerald-600 dark:stroke-emerald-400" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="220" y="161" width="56" height="6" rx="3" className="fill-slate-300 dark:fill-slate-600" />

                <rect x="292" y="158" width="28" height="12" rx="4" className="fill-cyan-500/20 stroke-cyan-500/70" strokeWidth="1.2" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
