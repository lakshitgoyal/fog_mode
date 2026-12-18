export type ConnectionStatus = 'safe' | 'tight' | 'at_risk' | 'unknown';

export type AppView = 'landing' | 'form' | 'dashboard' | 'guide';

export interface TripLeg1 {
  trainId: string;
  departureStation: string;
  arrivalStation: string;
  /** 24-hour HH:MM format, e.g. "18:10" */
  scheduledArrival: string;
}

export interface TripLeg2 {
  trainId: string;
  departureStation: string;
  /** 24-hour HH:MM format, e.g. "18:30" */
  scheduledDeparture: string;
}

export interface Trip {
  id: string;
  userId: string;
  leg1: TripLeg1;
  leg2: TripLeg2;
  /** Minutes required to change platforms / transfer (5–30). */
  bufferMinutes: number;
  createdAt: string;
  updatedAt: string;
}

export interface TrainStatus {
  trainId: string;
  /** Delay in minutes relative to schedule. 0 means on time. Null when unavailable. */
  delayMinutes: number | null;
  platform: string | null;
  /** ISO timestamp of when this status reading was captured. */
  lastUpdated: string | null;
  /** True when the feed is older than the staleness threshold or missing. */
  isStale: boolean;
  /** Indicates whether data came from mock service, simulation, or live API. */
  source: 'mock' | 'simulated' | 'api';
}

export interface AlternativeService {
  trainId: string;
  departureStation: string;
  departureTime: string;
  platform: string;
  destinationHint: string;
  /** Extra wait relative to the originally planned Leg 2 departure. */
  minutesAfterOriginal: number;
}

export interface ConnectionEvaluation {
  status: ConnectionStatus;
  /** Human-readable status label (always shown alongside icon and color). */
  label: string;
  /** Plain-language explanation of why the connection has this status. */
  reason: string;
  /** Expected Leg 1 arrival in HH:MM, or null when status is unknown. */
  expectedArrival: string | null;
  /** Minutes between Leg 1 expected arrival and Leg 2 scheduled departure. */
  timeUntilLeg2Departure: number | null;
  /** Minutes left after subtracting the transfer buffer. Negative means missed. */
  marginMinutes: number | null;
  /** Delay on Leg 1 in minutes, or null when unavailable. */
  delayMinutes: number | null;
  /** Earliest time passenger is ready to board Leg 2 (expectedArrival + buffer). */
  readyToBoardTime: string | null;
  /** Plain-language alert text ready for email/SMS notification. */
  alertMessage: string;
}

export interface AlertPreferences {
  enabled: boolean;
  email: string;
  lastNotifiedStatus: ConnectionStatus | null;
  lastNotifiedAt: string | null;
}

export interface StatusChangeLogEntry {
  id: string;
  tripId: string;
  previousStatus: ConnectionStatus | null;
  newStatus: ConnectionStatus;
  message: string;
  recipientEmail: string;
  timestamp: string;
}

export interface DemoSimulationState {
  /** Additive delay minutes applied on top of Leg 1 baseline mock status. */
  addedDelayMinutes: number;
  /** When true, getTrainStatus returns stale/missing data to demonstrate Unknown state. */
  forceStale: boolean;
  /** When true, getTrainStatus simulates a missing train record. */
  forceMissing: boolean;
}
