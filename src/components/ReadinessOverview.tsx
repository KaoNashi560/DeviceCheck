import { Camera, Mic, Monitor, Volume2 } from 'lucide-react';
import type {
  CameraTestResult,
  MicrophoneTestResult,
  ReadinessSummaryData,
  ScreenShareTestResult,
  SpeakerTestResult,
  TestKind,
} from '../types/diagnostics';
import {
  getCameraSummaryLabel,
  getMicrophoneSummaryLabel,
  getScreenSummaryLabel,
  getSpeakerSummaryLabel,
} from '../utils/readiness';
import { StatusBadge } from './StatusBadge';

interface ReadinessOverviewProps {
  camera: CameraTestResult;
  mic: MicrophoneTestResult;
  speaker: SpeakerTestResult;
  screen: ScreenShareTestResult;
  summary: ReadinessSummaryData;
  onSelectTest: (kind: TestKind) => void;
}

export function ReadinessOverview({
  camera,
  mic,
  speaker,
  screen,
  summary,
  onSelectTest,
}: ReadinessOverviewProps) {
  const cards: {
    kind: TestKind;
    title: string;
    optional?: boolean;
    status: CameraTestResult['status'];
    detail: string;
    icon: typeof Camera;
    actionLabel: string;
  }[] = [
    {
      kind: 'camera',
      title: 'Camera',
      status: camera.status,
      detail:
        camera.status === 'idle'
          ? 'Verify your webcam feed and lighting.'
          : getCameraSummaryLabel(camera),
      icon: Camera,
      actionLabel: camera.status === 'idle' ? 'Test Camera' : 'Retest',
    },
    {
      kind: 'microphone',
      title: 'Microphone',
      status: mic.status,
      detail:
        mic.status === 'idle'
          ? 'Check live input levels and voice playback.'
          : getMicrophoneSummaryLabel(mic),
      icon: Mic,
      actionLabel: mic.status === 'idle' ? 'Test Mic' : 'Retest',
    },
    {
      kind: 'speakers',
      title: 'Speakers',
      status: speaker.status,
      detail:
        speaker.status === 'idle'
          ? 'Play a chime and confirm audio output.'
          : getSpeakerSummaryLabel(speaker),
      icon: Volume2,
      actionLabel: speaker.status === 'idle' ? 'Test Speakers' : 'Retest',
    },
    {
      kind: 'screen',
      title: 'Screen Sharing',
      optional: true,
      status: screen.status,
      detail:
        screen.status === 'idle'
          ? 'Optional local check for presenting windows or tabs.'
          : getScreenSummaryLabel(screen),
      icon: Monitor,
      actionLabel: screen.status === 'idle' ? 'Test Screen' : 'Retest',
    },
  ];

  const bannerTone =
    summary.overallLevel === 'ready'
      ? 'border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/60 dark:bg-emerald-950/20'
      : summary.overallLevel === 'blocked'
        ? 'border-red-200 dark:border-red-500/30 bg-red-50/60 dark:bg-red-950/20'
        : summary.overallLevel === 'attention'
          ? 'border-amber-200 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-950/20'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B]';

  return (
    <section id="readiness" aria-labelledby="readiness-heading" className="no-print space-y-5">
      <div className={`rounded-xl border p-5 transition-colors ${bannerTone}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2
              id="readiness-heading"
              className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50"
            >
              {summary.headline}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {summary.subheadline}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <p className="font-mono text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {summary.essentialCompletedCount} of {summary.essentialTotalCount} essential checks completed
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Camera, microphone &amp; speakers
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.kind}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-4 flex flex-col justify-between gap-4 transition-colors hover:border-slate-300 dark:hover:border-slate-700"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-slate-900 dark:text-slate-100">
                    <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
                    <h3 className="font-display text-sm font-semibold">
                      {card.title}
                    </h3>
                    {card.optional && (
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-normal">
                        · Optional
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <StatusBadge status={card.status} />
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {card.detail}
                </p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onSelectTest(card.kind)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#202A3D] hover:bg-slate-100 dark:hover:bg-slate-700/80 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-indigo-500"
                >
                  {card.actionLabel}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        DeviceCheck verifies browser-accessible device behavior. It cannot guarantee performance inside a specific meeting platform or detect existing calendar, network, or account issues.
      </p>
    </section>
  );
}
