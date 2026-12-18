import { AlertCircle, ArrowLeft, RotateCcw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  DEFAULT_SAMPLE_TRIP_INPUT,
  formatTimeDisplay,
  parseTimeToMinutes,
} from '../services/trainService';
import type { Trip } from '../types';

interface TripFormProps {
  initialTrip: Trip | null;
  userId: string;
  onSave: (trip: Trip) => void;
  onCancel: () => void;
}

const BUFFER_PRESETS = [5, 10, 15, 20, 25, 30];

export function TripForm({
  initialTrip,
  userId,
  onSave,
  onCancel,
}: TripFormProps) {
  const seed = initialTrip ?? DEFAULT_SAMPLE_TRIP_INPUT;

  const [leg1Train, setLeg1Train] = useState(seed.leg1.trainId);
  const [leg1From, setLeg1From] = useState(seed.leg1.departureStation);
  const [leg1To, setLeg1To] = useState(seed.leg1.arrivalStation);
  const [leg1Arrival, setLeg1Arrival] = useState(seed.leg1.scheduledArrival);

  const [bufferMinutes, setBufferMinutes] = useState(seed.bufferMinutes);

  const [leg2Train, setLeg2Train] = useState(seed.leg2.trainId);
  const [leg2From, setLeg2From] = useState(seed.leg2.departureStation);
  const [leg2Departure, setLeg2Departure] = useState(
    seed.leg2.scheduledDeparture
  );

  const [errors, setErrors] = useState<string[]>([]);

  const handleLoadSample = () => {
    setLeg1Train(DEFAULT_SAMPLE_TRIP_INPUT.leg1.trainId);
    setLeg1From(DEFAULT_SAMPLE_TRIP_INPUT.leg1.departureStation);
    setLeg1To(DEFAULT_SAMPLE_TRIP_INPUT.leg1.arrivalStation);
    setLeg1Arrival(DEFAULT_SAMPLE_TRIP_INPUT.leg1.scheduledArrival);
    setBufferMinutes(DEFAULT_SAMPLE_TRIP_INPUT.bufferMinutes);
    setLeg2Train(DEFAULT_SAMPLE_TRIP_INPUT.leg2.trainId);
    setLeg2From(DEFAULT_SAMPLE_TRIP_INPUT.leg2.departureStation);
    setLeg2Departure(DEFAULT_SAMPLE_TRIP_INPUT.leg2.scheduledDeparture);
    setErrors([]);
  };

  const handleLeg1ToChange = (value: string) => {
    const prev = leg1To;
    setLeg1To(value);
    // Keep transfer station synced smoothly if the user hasn't diverged them.
    if (!leg2From || leg2From === prev) {
      setLeg2From(value);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: string[] = [];

    if (!leg1Train.trim()) nextErrors.push('Enter a train number or name for Leg 1.');
    if (!leg1From.trim()) nextErrors.push('Enter a departure station for Leg 1.');
    if (!leg1To.trim()) nextErrors.push('Enter an arrival station for Leg 1.');
    if (!leg2Train.trim()) nextErrors.push('Enter a train number or name for Leg 2.');
    if (!leg2From.trim()) nextErrors.push('Enter a departure station for Leg 2.');

    const arrMins = parseTimeToMinutes(leg1Arrival);
    const depMins = parseTimeToMinutes(leg2Departure);

    if (arrMins === null) {
      nextErrors.push('Choose a valid scheduled arrival time for Leg 1.');
    }
    if (depMins === null) {
      nextErrors.push('Choose a valid scheduled departure time for Leg 2.');
    }

    if (arrMins !== null && depMins !== null && depMins <= arrMins) {
      nextErrors.push(
        `Leg 2 must depart after Leg 1 arrives (${formatTimeDisplay(
          leg1Arrival
        )}). Pick a later departure time.`
      );
    }

    if (nextErrors.length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors([]);
    const nowIso = new Date().toISOString();
    const trip: Trip = {
      id: initialTrip ? initialTrip.id : `trip-${Date.now()}`,
      userId,
      leg1: {
        trainId: leg1Train.trim(),
        departureStation: leg1From.trim(),
        arrivalStation: leg1To.trim(),
        scheduledArrival: leg1Arrival,
      },
      leg2: {
        trainId: leg2Train.trim(),
        departureStation: leg2From.trim(),
        scheduledDeparture: leg2Departure,
      },
      bufferMinutes,
      createdAt: initialTrip ? initialTrip.createdAt : nowIso,
      updatedAt: nowIso,
    };

    onSave(trip);
  };

  // Live scheduled gap hint inside the form.
  const arrMins = parseTimeToMinutes(leg1Arrival);
  const depMins = parseTimeToMinutes(leg2Departure);
  const rawGap =
    arrMins !== null && depMins !== null ? depMins - arrMins : null;

  return (
    <main className="mx-auto max-w-3xl px-4 pb-16 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-6 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>

        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap text-sm font-medium text-blue-800 hover:text-blue-950 dark:text-blue-400 dark:hover:text-blue-300"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Fill sample trip</span>
        </button>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-8 dark:border-slate-800 dark:bg-[#131A26]">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-50">
          {initialTrip ? 'Edit your trip' : 'Add your trip'}
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-base dark:text-slate-400">
          We&apos;ve pre-filled a sample evening commute so you can check it in
          seconds, or enter your own trains below.
        </p>

        {errors.length > 0 && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900 dark:border-red-800/80 dark:bg-red-950/40 dark:text-red-200"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-semibold">Please check your times</p>
                {errors.map((err) => (
                  <p key={err}>{err}</p>
                ))}
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-8" noValidate>
          {/* Leg 1 */}
          <fieldset className="space-y-4">
            <legend className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Leg 1 — First train
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="leg1-train"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Train number or name
                </label>
                <input
                  id="leg1-train"
                  type="text"
                  value={leg1Train}
                  onChange={(e) => setLeg1Train(e.target.value)}
                  placeholder="e.g. 12004 Shatabdi Express"
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:placeholder:text-slate-500"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="leg1-from"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Departure station
                </label>
                <input
                  id="leg1-from"
                  type="text"
                  value={leg1From}
                  onChange={(e) => setLeg1From(e.target.value)}
                  placeholder="e.g. New Delhi"
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:placeholder:text-slate-500"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="leg1-to"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Arrival station
                </label>
                <input
                  id="leg1-to"
                  type="text"
                  value={leg1To}
                  onChange={(e) => handleLeg1ToChange(e.target.value)}
                  placeholder="e.g. Ghaziabad"
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:placeholder:text-slate-500"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="leg1-arrival"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Scheduled arrival time
                </label>
                <input
                  id="leg1-arrival"
                  type="time"
                  value={leg1Arrival}
                  onChange={(e) => setLeg1Arrival(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-base text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none sm:max-w-[220px] dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100"
                  required
                />
              </div>
            </div>
          </fieldset>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Transfer buffer */}
          <fieldset className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <legend className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Change platform / transfer buffer
              </legend>
              <span className="font-mono text-lg font-semibold text-blue-800 tabular-nums dark:text-blue-400">
                {bufferMinutes} min
              </span>
            </div>

            <div className="space-y-3">
              <label htmlFor="buffer-slider" className="sr-only">
                Transfer buffer in minutes
              </label>
              <input
                id="buffer-slider"
                type="range"
                min={5}
                max={30}
                step={1}
                value={bufferMinutes}
                onChange={(e) => setBufferMinutes(Number(e.target.value))}
                className="buffer-slider w-full cursor-pointer"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  5 min (fast walk)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {BUFFER_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBufferMinutes(preset)}
                      className={`min-h-[36px] min-w-[44px] rounded-lg px-2.5 font-mono text-xs font-medium tabular-nums transition-colors ${
                        bufferMinutes === preset
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {preset}m
                    </button>
                  ))}
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  30 min (accessible / luggage)
                </span>
              </div>
            </div>
          </fieldset>

          <hr className="border-slate-200 dark:border-slate-800" />

          {/* Leg 2 */}
          <fieldset className="space-y-4">
            <legend className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Leg 2 — Connecting train
            </legend>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="leg2-train"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Train number or name
                </label>
                <input
                  id="leg2-train"
                  type="text"
                  value={leg2Train}
                  onChange={(e) => setLeg2Train(e.target.value)}
                  placeholder="e.g. 14042 Mussoorie Express"
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:placeholder:text-slate-500"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="leg2-from"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Departure station
                </label>
                <input
                  id="leg2-from"
                  type="text"
                  value={leg2From}
                  onChange={(e) => setLeg2From(e.target.value)}
                  placeholder="e.g. Ghaziabad"
                  className="min-h-[46px] w-full rounded-xl border border-slate-300 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-100 dark:placeholder:text-slate-500"
                  required
                />
              </div>

              <div>
                <label
                  htmlFor="leg2-departure"
                  className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Scheduled departure time
                </label>
                <input
                  id="leg2-departure"
                  type="time"
                  value={leg2Departure}
                  onChange={(e) => setLeg2Departure(e.target.value)}
                  aria-invalid={rawGap !== null && rawGap <= 0}
                  className={`min-h-[46px] w-full rounded-xl border bg-white px-3.5 font-mono text-base text-slate-900 tabular-nums focus:outline-none dark:bg-[#0B0F17] dark:text-slate-100 ${
                    rawGap !== null && rawGap <= 0
                      ? 'border-red-500 focus:border-red-600 dark:border-red-500'
                      : 'border-slate-300 focus:border-blue-700 dark:border-slate-700'
                  }`}
                  required
                />
              </div>
            </div>

            {rawGap !== null && (
              <p
                className={`text-sm font-medium tabular-nums ${
                  rawGap <= 0
                    ? 'text-red-700 dark:text-red-400'
                    : rawGap < bufferMinutes
                    ? 'text-amber-800 dark:text-amber-400'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {rawGap <= 0
                  ? `Scheduled departure is not after Leg 1 arrival (${formatTimeDisplay(
                      leg1Arrival
                    )}).`
                  : `Scheduled window between trains: ${rawGap} min (${
                      rawGap - bufferMinutes >= 0
                        ? `${rawGap - bufferMinutes} min to spare if on time`
                        : `${Math.abs(
                            rawGap - bufferMinutes
                          )} min shorter than your buffer`
                    }).`}
              </p>
            )}
          </fieldset>

          {/* Actions */}
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCancel}
              className="min-h-[48px] rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-transparent dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[48px] rounded-xl bg-blue-800 px-6 text-base font-semibold text-white transition-colors hover:bg-blue-900 active:scale-[0.99] dark:bg-blue-600 dark:hover:bg-blue-500"
            >
              Check my connection
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
