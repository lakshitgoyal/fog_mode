import { Moon, Sun } from 'lucide-react';
import type { AppView } from '../types';

interface HeaderProps {
  activeView: AppView;
  hasSavedTrip: boolean;
  isDark: boolean;
  onNavigate: (view: AppView) => void;
  onToggleTheme: () => void;
}

export function Header({
  activeView,
  hasSavedTrip,
  isDark,
  onNavigate,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B0F17]/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
        {/* Zone 1: App name + short tagline */}
        <button
          type="button"
          onClick={() => onNavigate('landing')}
          className="group flex min-h-[44px] shrink-0 flex-col items-start justify-center text-left focus-visible:rounded-md"
        >
          <span className="whitespace-nowrap text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Fog Mode
          </span>
          <span className="hidden whitespace-nowrap text-xs font-medium text-slate-500 sm:block dark:text-slate-400">
            Train connection checker
          </span>
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary"
          className="flex items-center gap-4 text-sm font-medium sm:gap-6"
        >
          <button
            type="button"
            onClick={() => onNavigate('landing')}
            className={`hidden min-h-[44px] whitespace-nowrap px-1 transition-colors sm:inline-flex sm:items-center ${
              activeView === 'landing'
                ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8 dark:text-white dark:decoration-blue-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Home
          </button>

          {hasSavedTrip && (
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-1 transition-colors ${
                activeView === 'dashboard'
                  ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8 dark:text-white dark:decoration-blue-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              My trip
            </button>
          )}

          <button
            type="button"
            onClick={() => onNavigate('guide')}
            className={`inline-flex min-h-[44px] shrink-0 items-center whitespace-nowrap px-1 transition-colors ${
              activeView === 'guide'
                ? 'text-slate-900 underline decoration-blue-700 decoration-2 underline-offset-8 dark:text-white dark:decoration-blue-400'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            How it works
          </button>
        </nav>

        {/* Zone 3: Dark mode toggle */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {isDark ? (
              <Sun className="h-5 w-5" strokeWidth={1.8} />
            ) : (
              <Moon className="h-5 w-5" strokeWidth={1.8} />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
