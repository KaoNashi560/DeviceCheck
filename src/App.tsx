import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Mic,
  Monitor,
  Power,
  Volume2,
} from 'lucide-react';
import { MotionConfig, motion } from 'motion/react';
import { CameraTestPanel } from './components/CameraTestPanel';
import { CapabilityChecklist } from './components/CapabilityChecklist';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MicrophoneTestPanel } from './components/MicrophoneTestPanel';
import { PrivacyAndFaq } from './components/PrivacyAndFaq';
import { ReadinessOverview } from './components/ReadinessOverview';
import { ReadinessReport } from './components/ReadinessReport';
import { ScreenShareTestPanel } from './components/ScreenShareTestPanel';
import { SpeakerTestPanel } from './components/SpeakerTestPanel';
import { StatusBadge } from './components/StatusBadge';
import { ToastProvider, useToast } from './components/ToastProvider';
import { TroubleshootingGuide } from './components/TroubleshootingGuide';
import { useCameraTest } from './hooks/useCameraTest';
import { useCapabilities } from './hooks/useCapabilities';
import { useMediaDevices } from './hooks/useMediaDevices';
import { useMicrophoneTest } from './hooks/useMicrophoneTest';
import { useScreenShareTest } from './hooks/useScreenShareTest';
import { useSpeakerTest } from './hooks/useSpeakerTest';
import { useTheme } from './hooks/useTheme';
import type { GuidedStep, TestKind, WorkspaceMode } from './types/diagnostics';
import { evaluateReadiness } from './utils/readiness';

const GUIDED_STEPS: { id: GuidedStep; label: string; shortLabel: string; optional?: boolean }[] = [
  { id: 'camera', label: '1. Camera', shortLabel: 'Camera' },
  { id: 'microphone', label: '2. Microphone', shortLabel: 'Mic' },
  { id: 'speakers', label: '3. Speakers', shortLabel: 'Speakers' },
  { id: 'screen', label: '4. Screen Share', shortLabel: 'Screen', optional: true },
  { id: 'results', label: '5. Results', shortLabel: 'Results' },
];

function DeviceCheckWorkspace() {
  const { theme, toggleTheme } = useTheme();
  const { addToast } = useToast();
  const { capabilities, refreshPermissions } = useCapabilities();
  const { devices, refreshDevices } = useMediaDevices();

  const [mode, setMode] = useState<WorkspaceMode>('guided');
  const [guidedStep, setGuidedStep] = useState<GuidedStep>('camera');
  const [quickTab, setQuickTab] = useState<TestKind>('camera');

  const workspaceRef = useRef<HTMLElement | null>(null);
  const reportRef = useRef<HTMLDivElement | null>(null);

  const handleDevicesRefresh = useCallback(async () => {
    await Promise.all([refreshDevices(), refreshPermissions()]);
  }, [refreshDevices, refreshPermissions]);

  const camera = useCameraTest({
    onDevicesNeedRefresh: handleDevicesRefresh,
    onToast: addToast,
  });

  const mic = useMicrophoneTest({
    supportedConstraints: capabilities.supportedConstraints,
    onDevicesNeedRefresh: handleDevicesRefresh,
    onToast: addToast,
  });

  const speaker = useSpeakerTest({
    hasSetSinkId: capabilities.hasSetSinkId,
    hasSelectAudioOutput: capabilities.hasSelectAudioOutput,
    onDevicesNeedRefresh: handleDevicesRefresh,
    onToast: addToast,
  });

  const screen = useScreenShareTest({
    hasGetDisplayMedia: capabilities.hasGetDisplayMedia,
    onToast: addToast,
  });

  const hasActiveMedia =
    camera.isActive ||
    mic.result.streamActive ||
    mic.isRecording ||
    speaker.isPlaying ||
    screen.isActive;

  const stopAllDevices = useCallback(() => {
    camera.stopCamera(true);
    mic.stopMicrophone();
    speaker.stopSound();
    screen.stopSharing();
    addToast({
      title: 'All active devices stopped',
      description: 'Camera, microphone, audio playback, and screen capture released.',
      variant: 'info',
    });
  }, [camera, mic, speaker, screen, addToast]);

  const resetSession = useCallback(() => {
    camera.resetCamera();
    mic.resetMicrophone();
    speaker.resetSpeakers();
    screen.resetScreenShare();
    setGuidedStep('camera');
    addToast({
      title: 'Session reset',
      description: 'All test outcomes and temporary recordings cleared.',
      variant: 'info',
    });
  }, [camera, mic, speaker, screen, addToast]);

  const retestAll = useCallback(() => {
    camera.resetCamera();
    mic.resetMicrophone();
    speaker.resetSpeakers();
    screen.resetScreenShare();
    setMode('guided');
    setGuidedStep('camera');
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [camera, mic, speaker, screen]);

  const summary = useMemo(
    () => evaluateReadiness(camera.result, mic.result, speaker.result, screen.result),
    [camera.result, mic.result, speaker.result, screen.result],
  );

  // ?autostart=1 support for direct workspace focus without triggering automatic hardware access
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      setMode('guided');
      setGuidedStep('camera');
      workspaceRef.current?.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  }, []);

  const handleStartGuided = () => {
    setMode('guided');
    setGuidedStep('camera');
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleStartQuick = () => {
    setMode('quick');
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectTestFromOverview = (kind: TestKind) => {
    if (mode === 'guided') {
      setGuidedStep(kind);
    } else {
      setQuickTab(kind);
    }
    workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activePanelKind: TestKind | 'results' =
    mode === 'guided' ? guidedStep : quickTab;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] dark:bg-[#090E1A] text-[#0F172A] dark:text-[#F8FAFC] transition-colors duration-200">
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <main className="flex-1">
        <HeroSection onStartGuided={handleStartGuided} onStartQuick={handleStartQuick} />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
          {/* Readiness Overview Cards */}
          <ReadinessOverview
            camera={camera.result}
            mic={mic.result}
            speaker={speaker.result}
            screen={screen.result}
            summary={summary}
            onSelectTest={handleSelectTestFromOverview}
          />

          {/* Main Interactive Device Testing Workspace */}
          <section
            id="workspace"
            ref={workspaceRef}
            aria-labelledby="workspace-heading"
            className="no-print space-y-5 scroll-mt-20"
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2
                  id="workspace-heading"
                  className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50"
                >
                  Device Testing Workspace
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                  Follow the guided check step by step, or switch to Quick Test to run any check independently.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {hasActiveMedia && (
                  <button
                    type="button"
                    onClick={stopAllDevices}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-red-500"
                  >
                    <Power className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Stop All Devices</span>
                  </button>
                )}

                <div
                  role="tablist"
                  aria-label="Testing mode"
                  className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-[#151C2B] border border-slate-200 dark:border-slate-800"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'guided'}
                    onClick={() => setMode('guided')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      mode === 'guided'
                        ? 'bg-white dark:bg-[#202A3D] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Guided Check
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'quick'}
                    onClick={() => setMode('quick')}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                      mode === 'quick'
                        ? 'bg-white dark:bg-[#202A3D] text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    Quick Test
                  </button>
                </div>
              </div>
            </div>

            {/* Stepper / Quick Tab Bar */}
            {mode === 'guided' ? (
              <nav
                aria-label="Guided device check steps"
                className="grid grid-cols-2 sm:grid-cols-5 gap-2"
              >
                {GUIDED_STEPS.map((step) => {
                  const isCurrent = guidedStep === step.id;
                  const isDone =
                    (step.id === 'camera' && camera.result.status === 'user-confirmed') ||
                    (step.id === 'microphone' &&
                      (mic.result.status === 'user-confirmed' || mic.result.status === 'verified')) ||
                    (step.id === 'speakers' && speaker.result.status === 'user-confirmed') ||
                    (step.id === 'screen' && screen.result.status === 'user-confirmed');

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => setGuidedStep(step.id)}
                      aria-current={isCurrent ? 'step' : undefined}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg border text-left text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                        isCurrent
                          ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#202A3D]'
                      }`}
                    >
                      <span className="truncate">{step.label}</span>
                      {isDone && (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </nav>
            ) : (
              <div
                role="tablist"
                aria-label="Individual device tests"
                className="grid grid-cols-2 sm:grid-cols-4 gap-2"
              >
                {(
                  [
                    { id: 'camera', label: 'Camera', icon: Camera },
                    { id: 'microphone', label: 'Microphone', icon: Mic },
                    { id: 'speakers', label: 'Speakers', icon: Volume2 },
                    { id: 'screen', label: 'Screen Share', icon: Monitor },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon;
                  const active = quickTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setQuickTab(tab.id)}
                      className={`flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg border text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                        active
                          ? 'border-indigo-500 dark:border-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#202A3D]'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Two-Column Desktop Workspace */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Primary Active Test Card */}
              <motion.div
                key={activePanelKind}
                initial={{ opacity: 0.6, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-5 sm:p-6"
              >
                {activePanelKind === 'camera' && (
                  <CameraTestPanel
                    result={camera.result}
                    cameras={devices.cameras}
                    selectedDeviceId={camera.selectedDeviceId}
                    resolution={camera.resolution}
                    mirrored={camera.mirrored}
                    isActive={camera.isActive}
                    playbackError={camera.playbackError}
                    supportedConstraints={capabilities.supportedConstraints}
                    onStart={() => void camera.startCamera()}
                    onStop={() => camera.stopCamera(true)}
                    onSelectDevice={(id) => void camera.switchDevice(id)}
                    onChangeResolution={(res) => void camera.changeResolution(res)}
                    onToggleMirror={camera.setMirrored}
                    onAttachVideo={camera.attachVideoElement}
                    onConfirm={camera.confirmCamera}
                    guidedControls={
                      mode === 'guided'
                        ? {
                            onSkip: () => {
                              camera.skipCamera();
                              setGuidedStep('microphone');
                            },
                            onNext: () => setGuidedStep('microphone'),
                          }
                        : undefined
                    }
                  />
                )}

                {activePanelKind === 'microphone' && (
                  <MicrophoneTestPanel
                    result={mic.result}
                    microphones={devices.microphones}
                    selectedDeviceId={mic.selectedDeviceId}
                    processing={mic.processing}
                    supportedConstraints={capabilities.supportedConstraints}
                    isRecording={mic.isRecording}
                    recordingSeconds={mic.recordingSeconds}
                    maxRecordingSeconds={mic.maxRecordingSeconds}
                    recordingUrl={mic.recordingUrl}
                    recordingError={mic.recordingError}
                    onStart={() => void mic.startMicrophone()}
                    onStop={mic.stopMicrophone}
                    onSelectDevice={(id) => void mic.switchDevice(id)}
                    onUpdateProcessing={(next) => void mic.updateProcessing(next)}
                    onStartRecording={mic.startRecording}
                    onStopRecording={mic.stopRecording}
                    onDeleteRecording={mic.deleteRecording}
                    onConfirmPlayback={mic.confirmPlayback}
                    registerLevelSubscriber={mic.registerLevelSubscriber}
                    guidedControls={
                      mode === 'guided'
                        ? {
                            onBack: () => setGuidedStep('camera'),
                            onSkip: () => {
                              mic.skipMicrophone();
                              setGuidedStep('speakers');
                            },
                            onNext: () => setGuidedStep('speakers'),
                          }
                        : undefined
                    }
                  />
                )}

                {activePanelKind === 'speakers' && (
                  <SpeakerTestPanel
                    result={speaker.result}
                    isPlaying={speaker.isPlaying}
                    speakers={devices.speakers}
                    selectedSinkId={speaker.selectedSinkId}
                    hasSetSinkId={capabilities.hasSetSinkId}
                    hasSelectAudioOutput={capabilities.hasSelectAudioOutput}
                    onPlay={() => void speaker.playTestSound()}
                    onStop={speaker.stopSound}
                    onVolumeChange={speaker.setVolume}
                    onSelectDevice={(id, label) => void speaker.selectOutputDevice(id, label)}
                    onPromptOutputPicker={() => void speaker.promptOutputPicker()}
                    onConfirm={speaker.confirmHeard}
                    guidedControls={
                      mode === 'guided'
                        ? {
                            onBack: () => setGuidedStep('microphone'),
                            onSkip: () => {
                              speaker.skipSpeakers();
                              setGuidedStep('screen');
                            },
                            onNext: () => setGuidedStep('screen'),
                          }
                        : undefined
                    }
                  />
                )}

                {activePanelKind === 'screen' && (
                  <ScreenShareTestPanel
                    result={screen.result}
                    isActive={screen.isActive}
                    onStart={() => void screen.startScreenShare()}
                    onStop={screen.stopSharing}
                    onAttachVideo={screen.attachVideoElement}
                    onConfirm={screen.confirmScreenShare}
                    guidedControls={
                      mode === 'guided'
                        ? {
                            onBack: () => setGuidedStep('speakers'),
                            onSkip: () => {
                              screen.skipScreenShare();
                              setGuidedStep('results');
                            },
                            onNext: () => setGuidedStep('results'),
                          }
                        : undefined
                    }
                  />
                )}

                {activePanelKind === 'results' && (
                  <ReadinessReport
                    camera={camera.result}
                    mic={mic.result}
                    speaker={speaker.result}
                    screen={screen.result}
                    summary={summary}
                    hasActiveMedia={hasActiveMedia}
                    onRetestAll={retestAll}
                    onResetSession={resetSession}
                    onNotifyCopied={() =>
                      addToast({ title: 'Results copied to clipboard', variant: 'success' })
                    }
                    guidedBack={() => setGuidedStep('screen')}
                  />
                )}
              </motion.div>

              {/* Secondary Status & Capability Sidebar */}
              <aside className="lg:col-span-4 space-y-5">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Session Status
                    </h3>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {summary.essentialCompletedCount}/{summary.essentialTotalCount} core
                    </span>
                  </div>

                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectTestFromOverview('camera')}
                        className="font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        Camera
                      </button>
                      <StatusBadge status={camera.result.status} />
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectTestFromOverview('microphone')}
                        className="font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        Microphone
                      </button>
                      <StatusBadge status={mic.result.status} />
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectTestFromOverview('speakers')}
                        className="font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        Speakers
                      </button>
                      <StatusBadge status={speaker.result.status} />
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectTestFromOverview('screen')}
                        className="font-medium text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        Screen Share
                      </button>
                      <StatusBadge status={screen.result.status} />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (mode === 'guided') {
                          setGuidedStep('results');
                        } else {
                          reportRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#202A3D] hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>View Report</span>
                    </button>
                    {hasActiveMedia && (
                      <button
                        type="button"
                        onClick={stopAllDevices}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <Power className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Stop All</span>
                      </button>
                    )}
                  </div>
                </div>

                <CapabilityChecklist capabilities={capabilities} />
              </aside>
            </div>
          </section>

          {/* Printable / Full Readiness Summary Report (always rendered for Quick Mode & Print Output) */}
          {activePanelKind !== 'results' && (
            <section
              ref={reportRef}
              aria-labelledby="summary-report-heading"
              className="space-y-4"
            >
              <h2
                id="summary-report-heading"
                className="no-print font-display text-2xl font-bold text-slate-900 dark:text-slate-50"
              >
                Meeting Readiness Summary
              </h2>
              <ReadinessReport
                camera={camera.result}
                mic={mic.result}
                speaker={speaker.result}
                screen={screen.result}
                summary={summary}
                hasActiveMedia={hasActiveMedia}
                onRetestAll={retestAll}
                onResetSession={resetSession}
                onNotifyCopied={() =>
                  addToast({ title: 'Results copied to clipboard', variant: 'success' })
                }
              />
            </section>
          )}

          <TroubleshootingGuide />
          <PrivacyAndFaq />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <DeviceCheckWorkspace />
      </ToastProvider>
    </MotionConfig>
  );
}
