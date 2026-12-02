import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-[#090E1A]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Logo className="w-6 h-6 shrink-0" />
          <div className="text-xs text-slate-600 dark:text-slate-400">
            <span className="font-display font-semibold text-slate-900 dark:text-slate-100">
              DeviceCheck
            </span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>Test your setup. Join with confidence.</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs text-slate-500 dark:text-slate-400">
          <a href="#workspace" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
            Test Devices
          </a>
          <a href="#readiness" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
            Readiness
          </a>
          <a href="#troubleshooting" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
            Troubleshooting
          </a>
          <a href="#faq" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
            FAQ
          </a>
        </div>
      </div>
    </footer>
  );
}
