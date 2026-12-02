import { useState } from 'react';
import { Camera, HelpCircle, Mic, Monitor, Volume2 } from 'lucide-react';

interface GuideItem {
  id: string;
  category: 'camera' | 'microphone' | 'speakers' | 'screen' | 'browser';
  title: string;
  causes: string[];
  fixes: string[];
}

const TROUBLESHOOTING_ITEMS: GuideItem[] = [
  {
    id: 'permission-denied',
    category: 'browser',
    title: 'Browser blocked camera or microphone access',
    causes: [
      'Access was denied or dismissed when the browser prompted.',
      'Your operating system privacy settings restrict browser hardware access.',
    ],
    fixes: [
      'Click the site settings or camera/lock icon in your browser address bar and change permissions to Allow.',
      'Check System Settings / Privacy & Security on macOS or Windows to confirm your browser is permitted.',
      'Reload or click Retry after updating permissions.',
    ],
  },
  {
    id: 'camera-busy',
    category: 'camera',
    title: 'Camera shows a black screen or appears busy',
    causes: [
      'Another video app (Zoom, Teams, Meet, OBS) is still holding the webcam.',
      'A physical privacy slider or hardware switch is closed.',
    ],
    fixes: [
      'Quit other video conferencing or recording software and retry.',
      'Check above the webcam lens for a sliding privacy shutter.',
      'Try switching the camera device or setting resolution to Automatic.',
    ],
  },
  {
    id: 'mic-quiet',
    category: 'microphone',
    title: 'Microphone shows no activity or sounds too quiet',
    causes: [
      'The active device is a closed laptop lid mic or distant webcam instead of your headset.',
      'A physical mute switch on your headset cable is engaged.',
      'OS input gain is turned down.',
    ],
    fixes: [
      'Select your preferred microphone from the Microphone selector.',
      'Check inline mute buttons on wired or wireless headsets.',
      'Raise input volume in your operating system Sound settings.',
    ],
  },
  {
    id: 'speaker-silent',
    category: 'speakers',
    title: 'Cannot hear the speaker test sound',
    causes: [
      'System volume is muted, or the browser tab itself is muted.',
      'Audio is routing to an unused Bluetooth headset, monitor speaker, or dock.',
    ],
    fixes: [
      'Verify your device volume and check that the browser tab does not show a muted icon.',
      'Disconnect idle Bluetooth devices or select the intended speakers in OS Sound Output.',
      'If your browser supports it, use the output selector inside the Speaker Test.',
    ],
  },
  {
    id: 'screen-blocked',
    category: 'screen',
    title: 'Screen sharing fails or shows a blank window',
    causes: [
      'Screen recording permission has not been granted to your browser in OS settings.',
      'You are using a mobile browser that does not support screen capture.',
    ],
    fixes: [
      'On macOS, enable Screen Recording for your browser in System Settings > Privacy & Security.',
      'Use a desktop browser (Chrome, Edge, Firefox, or Safari) to test screen sharing.',
    ],
  },
];

export function TroubleshootingGuide() {
  const [filter, setFilter] = useState<'all' | GuideItem['category']>('all');

  const visible =
    filter === 'all'
      ? TROUBLESHOOTING_ITEMS
      : TROUBLESHOOTING_ITEMS.filter((item) => item.category === filter);

  const tabs: { id: 'all' | GuideItem['category']; label: string }[] = [
    { id: 'all', label: 'All Topics' },
    { id: 'camera', label: 'Camera' },
    { id: 'microphone', label: 'Microphone' },
    { id: 'speakers', label: 'Speakers' },
    { id: 'screen', label: 'Screen Share' },
    { id: 'browser', label: 'Permissions' },
  ];

  const iconFor = (cat: GuideItem['category']) => {
    switch (cat) {
      case 'camera':
        return Camera;
      case 'microphone':
        return Mic;
      case 'speakers':
        return Volume2;
      case 'screen':
        return Monitor;
      default:
        return HelpCircle;
    }
  };

  return (
    <section id="troubleshooting" aria-labelledby="troubleshooting-heading" className="no-print space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            id="troubleshooting-heading"
            className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50"
          >
            Troubleshooting Guide
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Quick fixes for common pre-meeting camera, audio, and permission issues.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter troubleshooting topics"
          className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#151C2B] border border-slate-200 dark:border-slate-800"
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white dark:bg-[#202A3D] text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visible.map((item) => {
          const Icon = iconFor(item.category);
          return (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#151C2B] p-5 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <Icon className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" aria-hidden="true" />
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
              </div>
              <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <p className="font-medium text-slate-700 dark:text-slate-200">
                  Possible causes:
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  {item.causes.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
                <p className="font-medium text-slate-700 dark:text-slate-200 pt-1">
                  Recommended steps:
                </p>
                <ol className="list-decimal pl-4 space-y-1">
                  {item.fixes.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ol>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
