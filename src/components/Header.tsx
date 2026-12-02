import { Moon, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import { Logo } from './Logo';

interface HeaderProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200/90 dark:border-slate-800/90 bg-[#F8FAFC]/90 dark:bg-[#090E1A]/90 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500 rounded-md"
        >
          <Logo className="w-7 h-7 shrink-0" />
          <span className="font-display">DeviceCheck</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#workspace"
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Test Devices
          </a>
          <a
            href="#readiness"
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Readiness
          </a>
          <a
            href="#troubleshooting"
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Troubleshooting
          </a>
          <a
            href="#faq"
            className="hover:text-slate-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 py-1"
          >
            FAQ
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#151C2B] text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#202A3D] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-500"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" aria-hidden="true" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
