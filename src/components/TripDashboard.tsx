import {
  AlertTriangle,
  Bell,
  Check,
  Clock,
  Edit3,
  Plus,
  RefreshCw,
  RotateCcw,
  TrainFront,
  Trash2,
  X,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatTimeDisplay } from '../services/trainService';
import type {
  AlertPreferences,
  AlternativeService,
  ConnectionEvaluation,
  DemoSimulationState,
  StatusChangeLogEntry,
  TrainStatus,
  Trip,
} from '../types';
import { STATUS_CONFIG, StatusIndicator } from './StatusBadge';

interface TripDashboardProps {
  trip: Trip;
  savedTrips: Trip[];
  leg1Status: TrainStatus | null;
  evaluation: ConnectionEvaluation;
  alternatives: AlternativeService[];
  simulation: DemoSimulationState;
  alertPrefs: AlertPreferences;
  alertLog: StatusChangeLogEntry[];
  recentToast: StatusChangeLogEntry | null;
  isRefreshing: boolean;
  localUserId: string;
  onSimulateDelay: (minutesToAdd: number) => void;
  onToggleStale: () => void;
  onToggleMissing: () => void;
  onClearSimulation: () => void;
  onResetDemo: () => void;
  onRefresh: () => void;
  onEditTrip: () => void;
  onAddNewTrip: () => void;
  onSelectTrip: (tripId: string) => void;
  onDeleteTrip: (tripId: string) => void;
  onUpdateAlertPrefs: (enabled: boolean, email: string) => void;
  onDismissToast: () => void;
}

const DELAY_OPTIONS = [5, 15, 30];

export function TripDashboard({
  trip,
  savedTrips,
  leg1Status,
  evaluation,
  alternatives,
  simulation,
  alertPrefs,
  alertLog,
  recentToast,
  isRefreshing,
  localUserId,
  onSimulateDelay,
  onToggleStale,
  onToggleMissing,
  onClearSimulation,
  onResetDemo,
  onRefresh,
  onEditTrip,
  onAddNewTrip,
  onSelectTrip,
  onDeleteTrip,
  onUpdateAlertPrefs,
  onDismissToast,
}: TripDashboardProps) {
  const [emailInput, setEmailInput] = useState(alertPrefs.email);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [showDelayMenu, setShowDelayMenu] = useState(false);

  const cfg = STATUS_CONFIG[evaluation.status];
  const primaryAlt = alternatives[0] ?? null;
  const secondaryAlt = alternatives[1] ?? null;

  const isEmailValid = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

  const handleToggleAlerts = () => {
    if (alertPrefs.enabled) {
      setEmailError(null);
      onUpdateAlertPrefs(false, emailInput.trim());
      return;
    }

    if (!isEmailValid(emailInput)) {
      setEmailError('Enter a valid email address before turning alerts on.');
      return;
    }

    setEmailError(null);
    onUpdateAlertPrefs(true, emailInput.trim());
  };

  const handleEmailSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isEmailValid(emailInput)) {
      setEmailError('Enter a valid email address to receive alerts.');
      return;
    }
    setEmailError(null);
    onUpdateAlertPrefs(true, emailInput.trim());
  };

  const hasSimulationActive =
    simulation.addedDelayMinutes > 0 ||
    simulation.forceStale ||
    simulation.forceMissing;

  const lastUpdatedLabel = leg1Status?.lastUpdated
    ? new Date(leg1Status.lastUpdated).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Unavailable';

  const leg1Delayed =
    evaluation.delayMinutes !== null && evaluation.delayMinutes > 0;

  return (
    <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8 lg:pt-8">
      {/* Status-change alert toast (only appears when status actually changes) */}
      {recentToast && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3.5 text-sm text-blue-950 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-100"
        >
          <div className="flex items-start gap-2.5">
            <Bell
              className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold">
                Status changed — alert queued for {recentToast.recipientEmail}
              </p>
              <p className="mt-0.5 text-blue-900 dark:text-blue-200">
                {recentToast.message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissToast}
            aria-label="Dismiss notification"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-blue-800 hover:bg-blue-100 dark:text-blue-300 dark:hover:bg-blue-900/60"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Top row: Trip route title & quick actions */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Transfer at {trip.leg2.departureStation} · Updated {lastUpdatedLabel}
            {hasSimulationActive ? ' · Demo simulation active' : ''}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
            {trip.leg1.departureStation} to onward connection
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#131A26] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={onEditTrip}
            className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131A26] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Edit3 className="h-4 w-4" aria-hidden="true" />
            <span>Edit trip</span>
          </button>
        </div>
      </div>

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (Primary connection status, timeline, at-risk panel) */}
        <div className="space-y-6 lg:col-span-7">
          {/* Focal Connection Status Card */}
          <section
            aria-label="Connection status"
            className={`rounded-2xl border p-5 transition-colors sm:p-7 ${cfg.surface} ${cfg.border}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className={`text-xs font-semibold ${cfg.subtleText}`}>
                  Connection status
                </p>
                <div className="mt-1.5">
                  <StatusIndicator status={evaluation.status} size="lg" />
                </div>
              </div>

              {leg1Delayed && evaluation.status !== 'unknown' && (
                <span className="font-mono text-sm font-semibold text-red-800 tabular-nums dark:text-red-300">
                  +{evaluation.delayMinutes} min late
                </span>
              )}
            </div>

            <p className={`mt-4 text-base leading-relaxed sm:text-lg ${cfg.text}`}>
              {evaluation.reason}
            </p>

            {/* 3-metric calm departure strip */}
            <div className="mt-6 grid grid-cols-1 gap-4 border-t border-black/10 pt-5 sm:grid-cols-3 dark:border-white/10">
              <div>
                <p className={`text-xs font-medium ${cfg.subtleText}`}>
                  Leg 1 expected arrival
                </p>
                <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${cfg.text}`}>
                  {evaluation.expectedArrival
                    ? formatTimeDisplay(evaluation.expectedArrival)
                    : '—'}
                </p>
                <p className={`mt-0.5 text-xs tabular-nums ${cfg.subtleText}`}>
                  Scheduled {formatTimeDisplay(trip.leg1.scheduledArrival)}
                </p>
              </div>

              <div>
                <p className={`text-xs font-medium ${cfg.subtleText}`}>
                  Transfer buffer
                </p>
                <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${cfg.text}`}>
                  {trip.bufferMinutes} min
                </p>
                <p className={`mt-0.5 text-xs ${cfg.subtleText}`}>
                  To change platforms
                </p>
              </div>

              <div>
                <p className={`text-xs font-medium ${cfg.subtleText}`}>
                  Before Leg 2 leaves
                </p>
                <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${cfg.text}`}>
                  {evaluation.timeUntilLeg2Departure === null
                    ? '—'
                    : evaluation.timeUntilLeg2Departure < 0
                    ? `${Math.abs(evaluation.timeUntilLeg2Departure)} min past`
                    : `${evaluation.timeUntilLeg2Departure} min`}
                </p>
                <p className={`mt-0.5 text-xs tabular-nums ${cfg.subtleText}`}>
                  {evaluation.marginMinutes === null
                    ? 'Waiting for live feed'
                    : evaluation.marginMinutes >= 0
                    ? `${evaluation.marginMinutes} min margin`
                    : `${Math.abs(evaluation.marginMinutes)} min short`}
                </p>
              </div>
            </div>
          </section>

          {/* At-Risk Panel (shown whenever connection is at risk) */}
          {evaluation.status === 'at_risk' && primaryAlt && (
            <section
              aria-labelledby="at-risk-heading"
              className="rounded-2xl border border-red-200 bg-white p-5 sm:p-6 dark:border-red-900/70 dark:bg-[#131A26]"
            >
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700 dark:bg-red-900/50 dark:text-red-300"
                  aria-hidden="true"
                >
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="at-risk-heading"
                    className="text-lg font-bold text-slate-900 dark:text-slate-50"
                  >
                    Take the next service instead
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {evaluation.reason}
                  </p>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-slate-50 p-4 dark:bg-[#0B0F17]">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Next alternative from {primaryAlt.departureStation}
                    </p>
                    <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {primaryAlt.trainId}
                    </p>
                  </div>
                  <p className="font-mono text-2xl font-bold text-blue-800 tabular-nums dark:text-blue-400">
                    {formatTimeDisplay(primaryAlt.departureTime)}
                  </p>
                </div>

                <p className="mt-2 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                  {primaryAlt.platform} · {primaryAlt.destinationHint} ·{' '}
                  {primaryAlt.minutesAfterOriginal} min after your original train
                </p>

                {secondaryAlt && (
                  <p className="mt-3 border-t border-slate-200 pt-2.5 text-xs text-slate-600 tabular-nums dark:border-slate-800 dark:text-slate-400">
                    Later option: <span className="font-medium text-slate-800 dark:text-slate-200">{secondaryAlt.trainId}</span> at{' '}
                    <span className="font-mono font-medium">
                      {formatTimeDisplay(secondaryAlt.departureTime)}
                    </span>{' '}
                    ({secondaryAlt.platform})
                  </p>
                )}
              </div>

              <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
                Sample alert text: &ldquo;{evaluation.alertMessage} Take the{' '}
                {formatTimeDisplay(primaryAlt.departureTime)} service instead.&rdquo;
              </p>
            </section>
          )}

          {/* Visual Timeline Card */}
          <section
            aria-labelledby="timeline-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#131A26]"
          >
            <div className="mb-5 flex items-baseline justify-between gap-3">
              <h2
                id="timeline-heading"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Your journey timeline
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {leg1Status?.source === 'simulated'
                  ? 'Simulated feed'
                  : leg1Status?.source === 'api'
                  ? 'Live feed'
                  : 'Sample feed'}
              </span>
            </div>

            <ol className="relative space-y-0">
              {/* Step 1: Leg 1 Departure */}
              <li className="relative flex gap-4 pb-6">
                <div className="flex flex-col items-center">
                  <span className="mt-1 flex h-4 w-4 shrink-0 rounded-full border-[3px] border-slate-800 bg-white dark:border-slate-200 dark:bg-[#131A26]" />
                  <span className="mt-1 w-0.5 flex-1 bg-slate-300 dark:bg-slate-700" />
                </div>
                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {trip.leg1.departureStation}
                    </p>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Leg 1 starts
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                    <TrainFront className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{trip.leg1.trainId}</span>
                  </p>
                </div>
              </li>

              {/* Step 2: Leg 1 Arrival at interchange */}
              <li className="relative flex gap-4 pb-6">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1 flex h-4 w-4 shrink-0 rounded-full border-[3px] bg-white dark:bg-[#131A26] ${cfg.nodeRing}`}
                  />
                  <span
                    className={`mt-1 w-0.5 flex-1 ${cfg.connectorLine}`}
                  />
                </div>
                <div className="min-w-0 flex-1 pb-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {trip.leg1.arrivalStation}
                    </p>
                    <div className="flex items-baseline gap-2 font-mono tabular-nums">
                      {leg1Delayed && (
                        <span className="text-xs text-slate-500 line-through dark:text-slate-500">
                          {formatTimeDisplay(trip.leg1.scheduledArrival)}
                        </span>
                      )}
                      <span
                        className={`text-sm font-semibold ${
                          leg1Delayed
                            ? 'text-red-700 dark:text-red-400'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {evaluation.expectedArrival
                          ? formatTimeDisplay(evaluation.expectedArrival)
                          : formatTimeDisplay(trip.leg1.scheduledArrival)}
                      </span>
                    </div>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                    {evaluation.status === 'unknown'
                      ? 'Scheduled arrival · Live delay unavailable'
                      : leg1Delayed
                      ? `Expected arrival (+${evaluation.delayMinutes} min late)${
                          leg1Status?.platform ? ` · ${leg1Status.platform}` : ''
                        }`
                      : `On time${
                          leg1Status?.platform ? ` · ${leg1Status.platform}` : ''
                        }`}
                  </p>
                </div>
              </li>

              {/* Step 3: Transfer buffer interval */}
              <li className="relative flex gap-4 pb-6">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${cfg.iconBg}`}
                    aria-hidden="true"
                  >
                    <Clock className="h-3 w-3" strokeWidth={2.5} />
                  </span>
                  <span
                    className={`mt-1 w-0.5 flex-1 ${cfg.connectorLine}`}
                  />
                </div>
                <div className="min-w-0 flex-1 rounded-xl bg-slate-50 px-3.5 py-2.5 dark:bg-[#0B0F17]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                      Change platforms · {trip.bufferMinutes} min buffer
                    </p>
                    <StatusIndicator status={evaluation.status} size="sm" />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                    {evaluation.readyToBoardTime
                      ? `Ready to board Leg 2 by ${formatTimeDisplay(
                          evaluation.readyToBoardTime
                        )}`
                      : 'Arrival time cannot be confirmed while feed is stale.'}
                  </p>
                </div>
              </li>

              {/* Step 4: Leg 2 Departure */}
              <li className="relative flex gap-4">
                <div className="flex flex-col items-center">
                  <span
                    className={`mt-1 flex h-4 w-4 shrink-0 rounded-full ${cfg.solidFill}`}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {trip.leg2.departureStation}
                    </p>
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatTimeDisplay(trip.leg2.scheduledDeparture)}
                    </span>
                  </div>
                  <p className="mt-0.5 flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400">
                    <TrainFront className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{trip.leg2.trainId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">Leg 2 departs</span>
                  </p>
                </div>
              </li>
            </ol>
          </section>
        </div>

        {/* RIGHT COLUMN (Demo simulation controls, Alerts, Saved trips) */}
        <div className="space-y-6 lg:col-span-5">
          {/* Demo Controls Card */}
          <section
            aria-labelledby="demo-controls-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#131A26]"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h2
                id="demo-controls-heading"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Demo controls
              </h2>
              {simulation.addedDelayMinutes > 0 && (
                <span className="font-mono text-xs font-medium text-amber-800 tabular-nums dark:text-amber-300">
                  +{simulation.addedDelayMinutes} min simulated
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Test how the connection changes when Leg 1 runs late or live data
              drops out.
            </p>

            {/* Primary Simulate delay button + instant presets */}
            <div className="mt-4 space-y-3">
              <button
                type="button"
                onClick={() => setShowDelayMenu((prev) => !prev)}
                aria-expanded={showDelayMenu}
                className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white"
              >
                <Clock className="h-4 w-4" aria-hidden="true" />
                <span>Simulate delay</span>
              </button>

              {/* Delay preset buttons always visible when toggled or for instant 1-tap demo */}
              <div
                className={`grid grid-cols-3 gap-2 ${
                  showDelayMenu ? 'opacity-100' : 'opacity-95'
                }`}
              >
                {DELAY_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onSimulateDelay(mins)}
                    className="min-h-[44px] rounded-xl border border-slate-300 bg-slate-50 px-2 font-mono text-sm font-semibold text-slate-900 tabular-nums transition-colors hover:border-slate-400 hover:bg-slate-100 active:scale-[0.98] dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    +{mins} min
                  </button>
                ))}
              </div>

              {/* Stale / Missing feed toggles to demonstrate grey Unknown state */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={onToggleStale}
                  className={`min-h-[42px] rounded-xl border px-3 text-xs font-medium transition-colors ${
                    simulation.forceStale
                      ? 'border-slate-800 bg-slate-800 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {simulation.forceStale ? 'Stale feed: On' : 'Test stale data'}
                </button>
                <button
                  type="button"
                  onClick={onToggleMissing}
                  className={`min-h-[42px] rounded-xl border px-3 text-xs font-medium transition-colors ${
                    simulation.forceMissing
                      ? 'border-slate-800 bg-slate-800 text-white dark:border-slate-200 dark:bg-slate-200 dark:text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {simulation.forceMissing ? 'Missing feed: On' : 'Test missing'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                <button
                  type="button"
                  onClick={onClearSimulation}
                  disabled={!hasSimulationActive}
                  className="min-h-[40px] rounded-lg px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  Clear delay
                </button>

                <button
                  type="button"
                  onClick={onResetDemo}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset demo</span>
                </button>
              </div>
            </div>
          </section>

          {/* Alerts Card */}
          <section
            aria-labelledby="alerts-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-[#131A26]"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2
                  id="alerts-heading"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Send me alerts
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Only sent when status changes, not on every refresh.
                </p>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={alertPrefs.enabled}
                aria-label="Send me alerts"
                onClick={handleToggleAlerts}
                className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                  alertPrefs.enabled
                    ? 'bg-blue-800 dark:bg-blue-500'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform ${
                    alertPrefs.enabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3" noValidate>
              <div>
                <label
                  htmlFor="alert-email"
                  className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Email address
                </label>
                <div className="flex gap-2">
                  <input
                    id="alert-email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (emailError) setEmailError(null);
                    }}
                    placeholder="you@example.com"
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border border-slate-300 bg-slate-50 px-3.5 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
                  >
                    {alertPrefs.enabled ? 'Update' : 'Turn on'}
                  </button>
                </div>
              </div>

              {emailError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-700 dark:text-red-400"
                >
                  {emailError}
                </p>
              )}

              {alertPrefs.enabled && alertPrefs.email && (
                <div className="flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-xs leading-relaxed text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <Check
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>
                    Alerts are on for <strong>{alertPrefs.email}</strong>. You
                    will only be notified when your status changes.
                  </span>
                </div>
              )}
            </form>

            {alertLog.length > 0 && (
              <div className="mt-4 border-t border-slate-200 pt-3.5 dark:border-slate-800">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Recent status changes
                </p>
                <ul className="mt-2 space-y-2">
                  {alertLog.slice(0, 3).map((entry) => (
                    <li
                      key={entry.id}
                      className="text-xs leading-relaxed text-slate-600 dark:text-slate-300"
                    >
                      <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                        {new Date(entry.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>{' '}
                      · {entry.message}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Saved Trips List (supports multiple saved trips in localStorage) */}
          <section
            aria-labelledby="saved-trips-heading"
            className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="saved-trips-heading"
                className="text-sm font-semibold text-slate-900 dark:text-slate-100"
              >
                Saved trips ({savedTrips.length})
              </h2>
              <button
                type="button"
                onClick={onAddNewTrip}
                className="inline-flex min-h-[40px] items-center gap-1 whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-blue-800 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add another</span>
              </button>
            </div>

            <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
              {savedTrips.map((item) => {
                const isActive = item.id === trip.id;
                return (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectTrip(item.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p
                        className={`truncate text-sm font-medium ${
                          isActive
                            ? 'text-blue-800 dark:text-blue-400'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        {item.leg1.departureStation} → {item.leg1.arrivalStation}
                      </p>
                      <p className="truncate font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {formatTimeDisplay(item.leg1.scheduledArrival)} arr ·{' '}
                        {formatTimeDisplay(item.leg2.scheduledDeparture)} dep
                      </p>
                    </button>

                    {savedTrips.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteTrip(item.id)}
                        aria-label={`Delete trip from ${item.leg1.departureStation}`}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-700 dark:hover:bg-slate-800 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>

            <p className="mt-3 border-t border-slate-100 pt-2.5 font-mono text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-500">
              Saved locally for ID: {localUserId}
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
