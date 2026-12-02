export type TestStatus =
  | 'idle'
  | 'requesting-permission'
  | 'testing'
  | 'active'
  | 'verified'
  | 'user-confirmed'
  | 'needs-attention'
  | 'blocked'
  | 'unsupported'
  | 'skipped'
  | 'error';

export type MediaErrorCategory =
  | 'permission-denied'
  | 'not-found'
  | 'device-busy'
  | 'overconstrained'
  | 'aborted'
  | 'insecure-context'
  | 'iframe-restricted'
  | 'unsupported'
  | 'playback-blocked'
  | 'cancelled'
  | 'unknown';

export interface TroubleshootingAdvice {
  category: MediaErrorCategory;
  title: string;
  summary: string;
  possibleCauses: string[];
  steps: string[];
  technicalDetail?: string;
}

export type ResolutionPreference = 'auto' | '720p' | '1080p';

export interface CameraSettingsInfo {
  deviceLabel: string;
  width?: number;
  height?: number;
  reportedFrameRate?: number;
  measuredPreviewFps?: number;
  facingMode?: string;
}

export interface CameraTestResult {
  status: TestStatus;
  permissionGranted: boolean;
  previewLoaded: boolean;
  hasNonZeroDimensions: boolean;
  userConfirmed: boolean | null;
  settings: CameraSettingsInfo | null;
  error: TroubleshootingAdvice | null;
  lastUpdatedAt: number | null;
}

export type AudioActivityLevel = 'no-signal' | 'low' | 'detected' | 'strong';

export interface MicrophoneSettingsInfo {
  deviceLabel: string;
  sampleRate?: number;
  channelCount?: number;
  echoCancellation?: boolean;
  noiseSuppression?: boolean;
  autoGainControl?: boolean;
}

export interface MicrophoneProcessingOptions {
  echoCancellation: boolean;
  noiseSuppression: boolean;
  autoGainControl: boolean;
}

export interface MicrophoneTestResult {
  status: TestStatus;
  permissionGranted: boolean;
  streamActive: boolean;
  signalObserved: boolean;
  peakLevel: number;
  activityLevel: AudioActivityLevel;
  recordingSupported: boolean;
  hasRecording: boolean;
  playbackConfirmed: boolean | null;
  settings: MicrophoneSettingsInfo | null;
  error: TroubleshootingAdvice | null;
  lastUpdatedAt: number | null;
}

export interface SpeakerTestResult {
  status: TestStatus;
  soundPlayed: boolean;
  userConfirmed: boolean | null;
  outputSelectionSupported: boolean;
  outputDeviceLabel: string;
  volume: number;
  error: TroubleshootingAdvice | null;
  lastUpdatedAt: number | null;
}

export interface ScreenShareTestResult {
  status: TestStatus;
  captureSupported: boolean;
  previewDisplayed: boolean;
  userConfirmed: boolean | null;
  displaySurface?: string;
  error: TroubleshootingAdvice | null;
  lastUpdatedAt: number | null;
}

export interface MediaDeviceOption {
  deviceId: string;
  kind: 'videoinput' | 'audioinput' | 'audiooutput';
  label: string;
  isGenericLabel: boolean;
}

export type PermissionQueryState = 'granted' | 'denied' | 'prompt' | 'unavailable';

export interface BrowserCapabilities {
  isSecureContext: boolean;
  isInIframe: boolean;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
  hasEnumerateDevices: boolean;
  hasWebAudio: boolean;
  hasMediaRecorder: boolean;
  supportedRecorderMimeType: string | null;
  hasSelectAudioOutput: boolean;
  hasSetSinkId: boolean;
  hasGetDisplayMedia: boolean;
  supportedConstraints: {
    echoCancellation: boolean;
    noiseSuppression: boolean;
    autoGainControl: boolean;
    width: boolean;
    height: boolean;
    frameRate: boolean;
  };
  cameraPermission: PermissionQueryState;
  microphonePermission: PermissionQueryState;
}

export type TestKind = 'camera' | 'microphone' | 'speakers' | 'screen';

export type WorkspaceMode = 'guided' | 'quick';

export type GuidedStep = 'camera' | 'microphone' | 'speakers' | 'screen' | 'results';

export type OverallReadinessLevel = 'ready' | 'attention' | 'incomplete' | 'blocked';

export interface ReadinessSummaryData {
  overallLevel: OverallReadinessLevel;
  headline: string;
  subheadline: string;
  essentialCompletedCount: number;
  essentialTotalCount: number;
  issues: string[];
  nextSteps: string[];
  generatedAt: Date;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: 'info' | 'success' | 'warning' | 'error';
}
