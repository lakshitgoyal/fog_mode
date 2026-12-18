import type {
  AlertPreferences,
  AlternativeService,
  ConnectionEvaluation,
  ConnectionStatus,
  DemoSimulationState,
  StatusChangeLogEntry,
  TrainStatus,
  Trip,
} from '../types';

/**
 * -----------------------------------------------------------------------------
 * SINGLE SERVICE LAYER FOR FOG MODE
 * -----------------------------------------------------------------------------
 * All data fetching, persistence, and alert calls live in this single module so
 * the static frontend can later point at an AWS API Gateway endpoint backed by
 * Lambda and DynamoDB without rewriting any UI components.
 *
 * Swap plan for production:
 * 1. Set `VITE_API_BASE_URL` (e.g. https://abc123.execute-api.ap-south-1.amazonaws.com/prod)
 * 2. In `getTrainStatus(trainId)`, replace the mock return with:
 *    `const res = await fetch(`${API_BASE_URL}/trains/${encodeURIComponent(trainId)}/status`);`
 * 3. In `getAlternativeServices(...)`, fetch `/departures?station=...&after=...`.
 * 4. In `listSavedTrips`, `saveTrip`, `deleteTrip`, call `/users/${userId}/trips`.
 * 5. In `saveAlertPreferences` & `notifyIfStatusChanged`, call `/users/${userId}/alerts`
 *    (sending email via Amazon SES from Lambda when status changes).
 * -----------------------------------------------------------------------------
 */

export const STORAGE_KEYS = {
  userId: 'fogmode_user_id',
  trips: 'fogmode_trips_v1',
  activeTripId: 'fogmode_active_trip_id',
  alerts: 'fogmode_alerts_v1',
  alertLog: 'fogmode_alert_log_v1',
  simulation: 'fogmode_simulation_v1',
  theme: 'fogmode_theme',
} as const;

/** Data older than 10 minutes is treated as stale -> "Unknown", never "Safe". */
export const STALE_THRESHOLD_MINUTES = 10;

/** Margin strictly below 10 minutes (and >= 0) is classified as "Tight". */
export const TIGHT_MARGIN_THRESHOLD_MINUTES = 10;

export const DEFAULT_SAMPLE_TRIP_INPUT = {
  leg1: {
    trainId: '12004 Shatabdi Express',
    departureStation: 'New Delhi',
    arrivalStation: 'Ghaziabad',
    scheduledArrival: '18:10',
  },
  bufferMinutes: 10,
  leg2: {
    trainId: '14042 Mussoorie Express',
    departureStation: 'Ghaziabad',
    scheduledDeparture: '18:30',
  },
};

/** Baseline mock status lookup keyed by lowercase train number/name fragment. */
const MOCK_TRAIN_BASELINES: Record<
  string,
  { delayMinutes: number; platform: string }
> = {
  '12004': { delayMinutes: 0, platform: 'Platform 2' },
  '14042': { delayMinutes: 0, platform: 'Platform 4' },
  '12418': { delayMinutes: 5, platform: 'Platform 1' },
  '12562': { delayMinutes: 12, platform: 'Platform 3' },
};

/** Mock onward departures used to suggest the next service when at risk. */
const MOCK_ALTERNATIVE_TEMPLATES: Array<{
  trainId: string;
  offsetMinutesFromScheduled: number;
  platform: string;
  destinationHint: string;
}> = [
  {
    trainId: '14206 Ayodhya Express',
    offsetMinutesFromScheduled: 15,
    platform: 'Platform 4',
    destinationHint: 'Same corridor · Direct',
  },
  {
    trainId: '64424 EMU Local',
    offsetMinutesFromScheduled: 28,
    platform: 'Platform 5',
    destinationHint: 'All stops · Regional',
  },
  {
    trainId: '15014 Ranikhet Express',
    offsetMinutesFromScheduled: 45,
    platform: 'Platform 3',
    destinationHint: 'Fast service · Direct',
  },
  {
    trainId: '14512 Nauchandi Express',
    offsetMinutesFromScheduled: 70,
    platform: 'Platform 2',
    destinationHint: 'Express · Next evening slot',
  },
  {
    trainId: '12036 Purnagiri Jan Shatabdi',
    offsetMinutesFromScheduled: 105,
    platform: 'Platform 4',
    destinationHint: 'Later service · Reserved',
  },
];

// -----------------------------------------------------------------------------
// Time helpers (24-hour HH:MM arithmetic)
// -----------------------------------------------------------------------------

export function parseTimeToMinutes(hhmm: string): number | null {
  if (!hhmm || !/^\d{2}:\d{2}$/.test(hhmm)) return null;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isInteger(h) || !Number.isInteger(m)) return null;
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function formatMinutesToTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimeDisplay(hhmm: string): string {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private browsing errors gracefully.
  }
}

// -----------------------------------------------------------------------------
// Local User ID (no login required)
// -----------------------------------------------------------------------------

export function getOrCreateLocalUserId(): string {
  try {
    const existing = window.localStorage.getItem(STORAGE_KEYS.userId);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `commuter-${crypto.randomUUID().slice(0, 8)}`
        : `commuter-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(STORAGE_KEYS.userId, generated);
    return generated;
  } catch {
    return 'commuter-local';
  }
}

// -----------------------------------------------------------------------------
// Demo Simulation State (routed through getTrainStatus)
// -----------------------------------------------------------------------------

export function getSimulationState(): DemoSimulationState {
  return safeReadJson<DemoSimulationState>(STORAGE_KEYS.simulation, {
    addedDelayMinutes: 0,
    forceStale: false,
    forceMissing: false,
  });
}

export function saveSimulationState(next: DemoSimulationState): void {
  safeWriteJson(STORAGE_KEYS.simulation, next);
}

// -----------------------------------------------------------------------------
// Train Status API (mocked locally — swap this function for a real API)
// -----------------------------------------------------------------------------

function findBaselineForTrain(trainId: string): {
  delayMinutes: number;
  platform: string;
} {
  const lower = trainId.toLowerCase();
  const matchedKey = Object.keys(MOCK_TRAIN_BASELINES).find((key) =>
    lower.includes(key)
  );
  if (matchedKey) return MOCK_TRAIN_BASELINES[matchedKey];
  return { delayMinutes: 0, platform: 'Platform 3' };
}

/**
 * Fetches the live status for a given train.
 * Replace the body of this function with a `fetch()` call to your API Gateway
 * endpoint when connecting real railway data.
 */
export async function getTrainStatus(
  trainId: string,
  simulation?: DemoSimulationState
): Promise<TrainStatus> {
  const sim = simulation ?? getSimulationState();
  const now = Date.now();

  if (sim.forceMissing) {
    return {
      trainId,
      delayMinutes: null,
      platform: null,
      lastUpdated: null,
      isStale: true,
      source: 'simulated',
    };
  }

  if (sim.forceStale) {
    // Timestamp older than STALE_THRESHOLD_MINUTES (28 minutes ago).
    const staleIso = new Date(now - 28 * 60 * 1000).toISOString();
    return {
      trainId,
      delayMinutes: 0,
      platform: findBaselineForTrain(trainId).platform,
      lastUpdated: staleIso,
      isStale: true,
      source: 'simulated',
    };
  }

  const baseline = findBaselineForTrain(trainId);
  const totalDelay = Math.max(0, baseline.delayMinutes + sim.addedDelayMinutes);

  return {
    trainId,
    delayMinutes: totalDelay,
    platform: baseline.platform,
    lastUpdated: new Date(now).toISOString(),
    isStale: false,
    source: sim.addedDelayMinutes > 0 ? 'simulated' : 'mock',
  };
}

/**
 * Checks whether a TrainStatus timestamp is missing or older than the threshold.
 */
export function isStatusStaleOrMissing(status: TrainStatus | null): boolean {
  if (!status) return true;
  if (status.isStale) return true;
  if (status.delayMinutes === null || !status.lastUpdated) return true;
  const updatedMs = Date.parse(status.lastUpdated);
  if (Number.isNaN(updatedMs)) return true;
  const ageMinutes = (Date.now() - updatedMs) / 60000;
  return ageMinutes > STALE_THRESHOLD_MINUTES;
}

// -----------------------------------------------------------------------------
// Alternative Services API (mocked locally — swap for real departures endpoint)
// -----------------------------------------------------------------------------

export function getAlternativeServices(
  trip: Trip,
  evaluation: ConnectionEvaluation
): AlternativeService[] {
  const leg2Mins = parseTimeToMinutes(trip.leg2.scheduledDeparture);
  if (leg2Mins === null) return [];

  const readyMins = evaluation.readyToBoardTime
    ? parseTimeToMinutes(evaluation.readyToBoardTime)
    : leg2Mins;

  const minCatchableMins = readyMins !== null ? readyMins : leg2Mins;

  const results: AlternativeService[] = MOCK_ALTERNATIVE_TEMPLATES.map(
    (tpl) => {
      const depMins = leg2Mins + tpl.offsetMinutesFromScheduled;
      return {
        trainId: tpl.trainId,
        departureStation: trip.leg2.departureStation,
        departureTime: formatMinutesToTime(depMins),
        platform: tpl.platform,
        destinationHint: tpl.destinationHint,
        minutesAfterOriginal: tpl.offsetMinutesFromScheduled,
        _depMins: depMins,
      };
    }
  )
    .filter((svc) => svc._depMins >= minCatchableMins)
    .map(({ _depMins: _unused, ...svc }) => svc);

  if (results.length > 0) return results.slice(0, 2);

  // Fallback if delay exceeds every mock template window.
  const fallbackOffset = Math.max(
    120,
    Math.ceil((minCatchableMins - leg2Mins + 15) / 15) * 15
  );
  return [
    {
      trainId: 'Next morning express',
      departureStation: trip.leg2.departureStation,
      departureTime: formatMinutesToTime(leg2Mins + fallbackOffset),
      platform: 'Check board',
      destinationHint: 'Earliest catchable service',
      minutesAfterOriginal: fallbackOffset,
    },
  ];
}

// -----------------------------------------------------------------------------
// Connection Evaluation Logic (Pure Function)
// -----------------------------------------------------------------------------

/**
 * Evaluates whether a commuter can make their connecting train.
 *
 * Rules:
 * - Missing or stale Leg 1 status -> "unknown" (never defaults to "safe")
 * - (Leg 1 expected arrival + transfer buffer) > Leg 2 departure -> "at_risk"
 * - Margin (Leg 2 departure - (Leg 1 expected arrival + buffer)) < 10 min -> "tight"
 * - Margin >= 10 min -> "safe"
 */
export function evaluateConnection(
  trip: Trip,
  leg1Status: TrainStatus | null
): ConnectionEvaluation {
  const scheduledArrivalMins = parseTimeToMinutes(trip.leg1.scheduledArrival);
  const leg2DepartureMins = parseTimeToMinutes(trip.leg2.scheduledDeparture);

  if (
    scheduledArrivalMins === null ||
    leg2DepartureMins === null ||
    isStatusStaleOrMissing(leg1Status)
  ) {
    return {
      status: 'unknown',
      label: 'Unknown',
      reason:
        leg1Status && !leg1Status.lastUpdated
          ? `Live data for ${trip.leg1.trainId} is missing. Check the station board before boarding.`
          : `Live status for ${trip.leg1.trainId} is stale or unavailable. We never mark stale data as safe.`,
      expectedArrival: null,
      timeUntilLeg2Departure: null,
      marginMinutes: null,
      delayMinutes: null,
      readyToBoardTime: null,
      alertMessage: `Status for your connection at ${trip.leg2.departureStation} is unknown. Live data for Leg 1 is unavailable — please check the station board.`,
    };
  }

  const delay = leg1Status!.delayMinutes ?? 0;
  const expectedArrivalMins = scheduledArrivalMins + delay;
  const readyToBoardMins = expectedArrivalMins + trip.bufferMinutes;
  const timeUntilLeg2 = leg2DepartureMins - expectedArrivalMins;
  const margin = leg2DepartureMins - readyToBoardMins;

  const expectedArrival = formatMinutesToTime(expectedArrivalMins);
  const readyToBoardTime = formatMinutesToTime(readyToBoardMins);
  const leg2Formatted = formatTimeDisplay(trip.leg2.scheduledDeparture);
  const station = trip.leg2.departureStation;

  let status: ConnectionStatus;
  let label: string;
  let reason: string;
  let alertMessage: string;

  if (margin < 0) {
    status = 'at_risk';
    label = 'At risk';
    if (timeUntilLeg2 <= 0) {
      const missedBy = Math.abs(timeUntilLeg2);
      reason =
        missedBy === 0
          ? `Leg 1 is running ${delay} min late and arrives right as Leg 2 leaves at ${leg2Formatted}. You need ${trip.bufferMinutes} min to change platforms.`
          : `Leg 1 is running ${delay} min late and arrives ${missedBy} min after Leg 2 leaves at ${leg2Formatted}. You need ${trip.bufferMinutes} min to change platforms.`;
    } else {
      reason = `Leg 1 is running ${delay} min late; you need ${trip.bufferMinutes} min to change platforms; Leg 2 leaves in ${timeUntilLeg2} min.`;
    }
    alertMessage = `Your connection at ${station} is at risk. Leg 1 is ${delay} min late.`;
  } else if (margin < TIGHT_MARGIN_THRESHOLD_MINUTES) {
    status = 'tight';
    label = 'Tight';
    if (delay === 0) {
      reason = `Leg 1 is on time, but after your ${trip.bufferMinutes} min platform change you only have ${margin} min to spare before Leg 2 leaves at ${leg2Formatted}.`;
    } else {
      reason = `Leg 1 is ${delay} min late; you need ${trip.bufferMinutes} min to change platforms, leaving ${margin} min to spare before Leg 2 leaves.`;
    }
    alertMessage = `Your connection at ${station} is tight. Leg 1 is ${delay} min late, leaving ${margin} min to spare.`;
  } else {
    status = 'safe';
    label = 'Safe';
    if (delay === 0) {
      reason = `Leg 1 is on time. You have ${timeUntilLeg2} min before Leg 2 leaves — enough for your ${trip.bufferMinutes} min transfer with ${margin} min to spare.`;
    } else {
      reason = `Leg 1 is ${delay} min late, yet you still have ${timeUntilLeg2} min before Leg 2 leaves (${margin} min to spare after your ${trip.bufferMinutes} min transfer).`;
    }
    alertMessage = `Your connection at ${station} is safe. You have ${margin} min to spare after changing platforms.`;
  }

  return {
    status,
    label,
    reason,
    expectedArrival,
    timeUntilLeg2Departure: timeUntilLeg2,
    marginMinutes: margin,
    delayMinutes: delay,
    readyToBoardTime,
    alertMessage,
  };
}

// -----------------------------------------------------------------------------
// Trip Persistence (localStorage — swap for DynamoDB via API Gateway)
// -----------------------------------------------------------------------------

export function buildSampleTrip(userId: string): Trip {
  const nowIso = new Date().toISOString();
  return {
    id: 'trip-sample-ghaziabad',
    userId,
    leg1: { ...DEFAULT_SAMPLE_TRIP_INPUT.leg1 },
    leg2: { ...DEFAULT_SAMPLE_TRIP_INPUT.leg2 },
    bufferMinutes: DEFAULT_SAMPLE_TRIP_INPUT.bufferMinutes,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function listSavedTrips(userId: string): Trip[] {
  const all = safeReadJson<Trip[]>(STORAGE_KEYS.trips, []);
  return all.filter((t) => t.userId === userId);
}

export function getActiveTripId(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.activeTripId);
  } catch {
    return null;
  }
}

export function setActiveTripId(tripId: string | null): void {
  try {
    if (!tripId) {
      window.localStorage.removeItem(STORAGE_KEYS.activeTripId);
    } else {
      window.localStorage.setItem(STORAGE_KEYS.activeTripId, tripId);
    }
  } catch {
    // Ignore storage errors.
  }
}

export function saveTrip(trip: Trip): Trip[] {
  const all = safeReadJson<Trip[]>(STORAGE_KEYS.trips, []);
  const idx = all.findIndex((t) => t.id === trip.id);
  const updatedTrip: Trip = {
    ...trip,
    updatedAt: new Date().toISOString(),
  };
  if (idx >= 0) {
    all[idx] = updatedTrip;
  } else {
    all.unshift(updatedTrip);
  }
  safeWriteJson(STORAGE_KEYS.trips, all);
  setActiveTripId(updatedTrip.id);
  return all.filter((t) => t.userId === trip.userId);
}

export function deleteTrip(userId: string, tripId: string): Trip[] {
  const all = safeReadJson<Trip[]>(STORAGE_KEYS.trips, []);
  const remaining = all.filter((t) => t.id !== tripId);
  safeWriteJson(STORAGE_KEYS.trips, remaining);
  const userTrips = remaining.filter((t) => t.userId === userId);
  if (getActiveTripId() === tripId) {
    setActiveTripId(userTrips[0]?.id ?? null);
  }
  return userTrips;
}

export function resetDemoTrip(userId: string): Trip {
  const sample = buildSampleTrip(userId);
  saveTrip(sample);
  saveSimulationState({
    addedDelayMinutes: 0,
    forceStale: false,
    forceMissing: false,
  });
  return sample;
}

// -----------------------------------------------------------------------------
// Alerts (only fire when connection status changes, never on refresh)
// -----------------------------------------------------------------------------

export function getAlertPreferences(userId: string): AlertPreferences {
  const map = safeReadJson<Record<string, AlertPreferences>>(
    STORAGE_KEYS.alerts,
    {}
  );
  return (
    map[userId] ?? {
      enabled: false,
      email: '',
      lastNotifiedStatus: null,
      lastNotifiedAt: null,
    }
  );
}

export function saveAlertPreferences(
  userId: string,
  prefs: AlertPreferences
): AlertPreferences {
  const map = safeReadJson<Record<string, AlertPreferences>>(
    STORAGE_KEYS.alerts,
    {}
  );
  map[userId] = prefs;
  safeWriteJson(STORAGE_KEYS.alerts, map);
  return prefs;
}

export function getAlertLog(): StatusChangeLogEntry[] {
  return safeReadJson<StatusChangeLogEntry[]>(STORAGE_KEYS.alertLog, []);
}

/**
 * Checks whether the connection status has changed compared to the last notified
 * status. If alerts are enabled and the status changed, logs a notification and
 * returns the new entry. Returns null if unchanged or alerts are off.
 */
export function notifyIfStatusChanged(
  userId: string,
  trip: Trip,
  evaluation: ConnectionEvaluation,
  alternative?: AlternativeService | null
): { triggered: StatusChangeLogEntry | null; prefs: AlertPreferences } {
  const prefs = getAlertPreferences(userId);

  if (!prefs.enabled || !prefs.email) {
    return { triggered: null, prefs };
  }

  // Only notify when the status actually changes, never on every refresh.
  if (prefs.lastNotifiedStatus === evaluation.status) {
    return { triggered: null, prefs };
  }

  const fullMessage =
    evaluation.status === 'at_risk' && alternative
      ? `${evaluation.alertMessage} Take the ${formatTimeDisplay(
          alternative.departureTime
        )} service instead.`
      : evaluation.alertMessage;

  const entry: StatusChangeLogEntry = {
    id: `alert-${Date.now()}`,
    tripId: trip.id,
    previousStatus: prefs.lastNotifiedStatus,
    newStatus: evaluation.status,
    message: fullMessage,
    recipientEmail: prefs.email,
    timestamp: new Date().toISOString(),
  };

  const nextPrefs: AlertPreferences = {
    ...prefs,
    lastNotifiedStatus: evaluation.status,
    lastNotifiedAt: entry.timestamp,
  };
  saveAlertPreferences(userId, nextPrefs);

  const existingLog = getAlertLog();
  safeWriteJson(STORAGE_KEYS.alertLog, [entry, ...existingLog].slice(0, 10));

  return { triggered: entry, prefs: nextPrefs };
}
