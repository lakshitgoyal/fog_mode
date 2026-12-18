import { useCallback, useEffect, useMemo, useState } from 'react';
import { GuideView } from './components/GuideView';
import { Header } from './components/Header';
import { LandingView } from './components/LandingView';
import { TripDashboard } from './components/TripDashboard';
import { TripForm } from './components/TripForm';
import {
  STORAGE_KEYS,
  deleteTrip,
  evaluateConnection,
  getActiveTripId,
  getAlertLog,
  getAlertPreferences,
  getAlternativeServices,
  getOrCreateLocalUserId,
  getSimulationState,
  getTrainStatus,
  listSavedTrips,
  notifyIfStatusChanged,
  resetDemoTrip,
  saveAlertPreferences,
  saveSimulationState,
  saveTrip,
  setActiveTripId,
} from './services/trainService';
import type {
  AlertPreferences,
  AppView,
  DemoSimulationState,
  StatusChangeLogEntry,
  TrainStatus,
  Trip,
} from './types';

function readInitialDarkMode(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('dark');
}

export default function App() {
  const [userId] = useState<string>(() => getOrCreateLocalUserId());
  const [isDark, setIsDark] = useState<boolean>(() => readInitialDarkMode());

  const [savedTrips, setSavedTrips] = useState<Trip[]>(() =>
    listSavedTrips(userId)
  );
  const [activeTripId, setActiveTripIdState] = useState<string | null>(() => {
    const storedId = getActiveTripId();
    const trips = listSavedTrips(userId);
    if (storedId && trips.some((t) => t.id === storedId)) return storedId;
    return trips[0]?.id ?? null;
  });

  const [view, setView] = useState<AppView>('landing');
  const [editingTrip, setEditingTrip] = useState<Trip | null>(null);

  const [simulation, setSimulation] = useState<DemoSimulationState>(() =>
    getSimulationState()
  );
  const [leg1Status, setLeg1Status] = useState<TrainStatus | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [alertPrefs, setAlertPrefs] = useState<AlertPreferences>(() =>
    getAlertPreferences(userId)
  );
  const [alertLog, setAlertLog] = useState<StatusChangeLogEntry[]>(() =>
    getAlertLog()
  );
  const [recentToast, setRecentToast] = useState<StatusChangeLogEntry | null>(
    null
  );

  const activeTrip = useMemo(() => {
    if (!activeTripId) return savedTrips[0] ?? null;
    return savedTrips.find((t) => t.id === activeTripId) ?? savedTrips[0] ?? null;
  }, [activeTripId, savedTrips]);

  // Sync dark mode class on <html> and persist preference.
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors.
    }
  }, [isDark]);

  // Fetch Leg 1 status through the single service layer whenever trip or simulation changes.
  const fetchStatusForTrip = useCallback(
    async (trip: Trip | null, sim: DemoSimulationState) => {
      if (!trip) {
        setLeg1Status(null);
        return;
      }
      setIsRefreshing(true);
      try {
        const status = await getTrainStatus(trip.leg1.trainId, sim);
        setLeg1Status(status);
      } finally {
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    void fetchStatusForTrip(activeTrip, simulation);
  }, [activeTrip, simulation, fetchStatusForTrip]);

  const evaluation = useMemo(() => {
    if (!activeTrip) return null;
    return evaluateConnection(activeTrip, leg1Status);
  }, [activeTrip, leg1Status]);

  const alternatives = useMemo(() => {
    if (!activeTrip || !evaluation) return [];
    return getAlternativeServices(activeTrip, evaluation);
  }, [activeTrip, evaluation]);

  // Trigger alert strictly when connection status changes (never on every refresh).
  useEffect(() => {
    if (!activeTrip || !evaluation || !leg1Status) return;
    if (!alertPrefs.enabled || !alertPrefs.email) return;

    const { triggered, prefs } = notifyIfStatusChanged(
      userId,
      activeTrip,
      evaluation,
      alternatives[0] ?? null
    );
    if (triggered) {
      setAlertPrefs(prefs);
      setAlertLog(getAlertLog());
      setRecentToast(triggered);
    }
  }, [
    userId,
    activeTrip,
    evaluation,
    leg1Status,
    alertPrefs.enabled,
    alertPrefs.email,
    alternatives,
  ]);

  const updateSimulation = (next: DemoSimulationState) => {
    setSimulation(next);
    saveSimulationState(next);
  };

  const handleSaveTrip = (trip: Trip) => {
    const updated = saveTrip(trip);
    setSavedTrips(updated);
    setActiveTripIdState(trip.id);
    setEditingTrip(null);
    setView('dashboard');
  };

  const handleResetDemo = () => {
    const sample = resetDemoTrip(userId);
    const updated = listSavedTrips(userId);
    setSavedTrips(updated);
    setActiveTripIdState(sample.id);
    const cleanSim: DemoSimulationState = {
      addedDelayMinutes: 0,
      forceStale: false,
      forceMissing: false,
    };
    setSimulation(cleanSim);
    setRecentToast(null);
    void fetchStatusForTrip(sample, cleanSim);
  };

  const handleSimulateDelay = (minutesToAdd: number) => {
    updateSimulation({
      addedDelayMinutes: simulation.addedDelayMinutes + minutesToAdd,
      forceStale: false,
      forceMissing: false,
    });
  };

  const handleToggleStale = () => {
    updateSimulation({
      ...simulation,
      forceStale: !simulation.forceStale,
      forceMissing: false,
    });
  };

  const handleToggleMissing = () => {
    updateSimulation({
      ...simulation,
      forceMissing: !simulation.forceMissing,
      forceStale: false,
    });
  };

  const handleClearSimulation = () => {
    updateSimulation({
      addedDelayMinutes: 0,
      forceStale: false,
      forceMissing: false,
    });
  };

  const handleSelectTrip = (tripId: string) => {
    setActiveTripId(tripId);
    setActiveTripIdState(tripId);
    setRecentToast(null);
  };

  const handleDeleteTrip = (tripId: string) => {
    const remaining = deleteTrip(userId, tripId);
    setSavedTrips(remaining);
    if (activeTripId === tripId) {
      setActiveTripIdState(remaining[0]?.id ?? null);
    }
    if (remaining.length === 0) {
      setView('landing');
    }
  };

  const handleUpdateAlertPrefs = (enabled: boolean, email: string) => {
    const nextPrefs: AlertPreferences = {
      enabled,
      email,
      // Keep lastNotifiedStatus synced to current status when turning alerts on
      // so turning on the toggle confirms without falsely firing a stale change.
      lastNotifiedStatus: enabled ? evaluation?.status ?? null : null,
      lastNotifiedAt: enabled ? new Date().toISOString() : null,
    };
    const saved = saveAlertPreferences(userId, nextPrefs);
    setAlertPrefs(saved);
  };

  const openAddForm = () => {
    setEditingTrip(null);
    setView('form');
  };

  const openEditForm = () => {
    setEditingTrip(activeTrip);
    setView('form');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9] text-slate-900 transition-colors dark:bg-[#0B0F17] dark:text-slate-100">
      <Header
        activeView={view}
        hasSavedTrip={savedTrips.length > 0}
        isDark={isDark}
        onNavigate={(nextView) => {
          if (nextView === 'dashboard' && !activeTrip) {
            openAddForm();
            return;
          }
          setView(nextView);
        }}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />

      <div className="flex-1">
        {view === 'landing' && (
          <LandingView
            hasSavedTrip={savedTrips.length > 0}
            onAddTrip={openAddForm}
            onOpenDashboard={() => setView('dashboard')}
          />
        )}

        {view === 'form' && (
          <TripForm
            initialTrip={editingTrip}
            userId={userId}
            onSave={handleSaveTrip}
            onCancel={() => setView(activeTrip ? 'dashboard' : 'landing')}
          />
        )}

        {view === 'dashboard' && activeTrip && evaluation && (
          <TripDashboard
            trip={activeTrip}
            savedTrips={savedTrips}
            leg1Status={leg1Status}
            evaluation={evaluation}
            alternatives={alternatives}
            simulation={simulation}
            alertPrefs={alertPrefs}
            alertLog={alertLog}
            recentToast={recentToast}
            isRefreshing={isRefreshing}
            localUserId={userId}
            onSimulateDelay={handleSimulateDelay}
            onToggleStale={handleToggleStale}
            onToggleMissing={handleToggleMissing}
            onClearSimulation={handleClearSimulation}
            onResetDemo={handleResetDemo}
            onRefresh={() => void fetchStatusForTrip(activeTrip, simulation)}
            onEditTrip={openEditForm}
            onAddNewTrip={openAddForm}
            onSelectTrip={handleSelectTrip}
            onDeleteTrip={handleDeleteTrip}
            onUpdateAlertPrefs={handleUpdateAlertPrefs}
            onDismissToast={() => setRecentToast(null)}
          />
        )}

        {view === 'guide' && (
          <GuideView
            onBack={() => setView(activeTrip ? 'dashboard' : 'landing')}
            onAddTrip={openAddForm}
          />
        )}
      </div>

      <footer className="border-t border-slate-200/80 py-6 dark:border-slate-800/80">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8 dark:text-slate-400">
          <p>Fog Mode — Calm connection checks for two-train commutes.</p>
          <p>Using sample train data · Trips stay on this device.</p>
        </div>
      </footer>
    </div>
  );
}
