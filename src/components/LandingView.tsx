import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  HelpCircle,
} from 'lucide-react';
import { useState } from 'react';

interface LandingViewProps {
  hasSavedTrip: boolean;
  onAddTrip: () => void;
  onOpenDashboard: () => void;
}

const HERO_IMAGE_PATH =
  '/src/assets/images/foggy_rail_platform_1797616964573.jpg';

const STATUS_LEGEND = [
  {
    key: 'safe',
    label: 'Safe',
    desc: '10+ min left after your transfer buffer.',
    Icon: CheckCircle2,
    iconColor: 'text-emerald-700 dark:text-emerald-400',
  },
  {
    key: 'tight',
    label: 'Tight',
    desc: 'Less than 10 min left after your buffer.',
    Icon: Clock,
    iconColor: 'text-amber-700 dark:text-amber-400',
  },
  {
    key: 'at_risk',
    label: 'At risk',
    desc: 'Expected arrival plus buffer passes departure.',
    Icon: AlertTriangle,
    iconColor: 'text-red-700 dark:text-red-400',
  },
  {
    key: 'unknown',
    label: 'Unknown',
    desc: 'Feed is missing or stale. Never assumed safe.',
    Icon: HelpCircle,
    iconColor: 'text-slate-600 dark:text-slate-400',
  },
];

export function LandingView({
  hasSavedTrip,
  onAddTrip,
  onOpenDashboard,
}: LandingViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-12 lg:px-8 lg:pt-16">
      {/* Split hero: crisp typography + single CTA on left, calm foggy rail scene on right */}
      <section className="grid items-stretch gap-8 lg:grid-cols-12 lg:gap-12">
        <div className="flex flex-col justify-center lg:col-span-6">
          <h1
            className="max-w-xl text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl dark:text-slate-50"
            style={{ textWrap: 'balance' }}
          >
            Late train? Know if you&apos;ll miss your connection.
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-300">
            Enter your two trains and how long you need to change platforms. Fog
            Mode checks the math calmly and suggests the next train if your
            connection is at risk.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <button
              type="button"
              onClick={onAddTrip}
              className="inline-flex min-h-[50px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-blue-800 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-blue-900 active:scale-[0.99] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              <span>Add my trip</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            {hasSavedTrip && (
              <button
                type="button"
                onClick={onOpenDashboard}
                className="inline-flex min-h-[44px] items-center justify-center whitespace-nowrap px-2 text-sm font-semibold text-slate-700 underline decoration-slate-300 underline-offset-4 transition-colors hover:text-slate-900 hover:decoration-slate-900 dark:text-slate-300 dark:decoration-slate-600 dark:hover:text-white"
              >
                Open saved trip
              </button>
            )}
          </div>

          <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
            No login required · Pre-filled sample route ready to test
          </p>
        </div>

        {/* Calm rail photograph with zero-broken-image fallback */}
        <div className="lg:col-span-6">
          <div className="relative h-64 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:h-80 lg:h-full lg:min-h-[380px] dark:border-slate-800 dark:bg-slate-900">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="A quiet commuter train arriving through light morning fog along a concrete station platform"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-200 via-slate-100 to-blue-100 px-6 text-center dark:from-slate-800 dark:via-slate-900 dark:to-slate-950">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Fog Mode
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Clear transfer timing on misty mornings
                </p>
              </div>
            )}
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/75 via-slate-950/30 to-transparent px-5 pb-5 pt-14"
            >
              <p className="font-mono text-xs font-medium text-slate-200 tabular-nums">
                Sample route · New Delhi → Ghaziabad → Onward
              </p>
              <p className="mt-1 text-sm font-semibold text-white">
                Instant buffer math for two-train commutes
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet hairline divider + 4-state status key */}
      <section
        aria-labelledby="status-key-heading"
        className="mt-14 border-t border-slate-200 pt-10 dark:border-slate-800"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <h2
            id="status-key-heading"
            className="text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100"
          >
            Four clear statuses
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Every state uses an icon and plain text, never color alone.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STATUS_LEGEND.map(({ key, label, desc, Icon, iconColor }) => (
            <div
              key={key}
              className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]"
            >
              <div className="flex items-center gap-2">
                <Icon
                  className={`h-5 w-5 shrink-0 ${iconColor}`}
                  strokeWidth={2}
                  aria-hidden="true"
                />
                <span className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {label}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
