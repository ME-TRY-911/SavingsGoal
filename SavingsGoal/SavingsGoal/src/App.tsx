import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  BellOff,
  BookOpen,
  Plus,
  Target,
  UserCheck,
} from 'lucide-react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider, testFirestoreConnection } from './firebase';
import {
  deleteGoalFromFirestore,
  loadReminderFromFirestore,
  saveGoalToFirestore,
  saveReminderToFirestore,
  saveUserProfile,
  seedCloudGoalsIfFirstLogin,
  subscribeUserGoals,
} from './utils/firestoreSync';
import { AccountSheet } from './components/AccountSheet';
import { ConfettiBurst } from './components/ConfettiBurst';
import { CustomAmountSheet } from './components/CustomAmountSheet';
import { DeleteConfirmSheet } from './components/DeleteConfirmSheet';
import { GoalCard } from './components/GoalCard';
import { GoalFocusPanel } from './components/GoalFocusPanel';
import { GoalFormSheet } from './components/GoalFormSheet';
import { GoogleIcon } from './components/GoogleIcon';
import { HistorySheet } from './components/HistorySheet';
import { HowItWorksView } from './components/HowItWorksView';
import { SkipTodaySheet } from './components/SkipTodaySheet';
import { SummaryView } from './components/SummaryView';
import {
  GOAL_CATEGORIES,
  type GoalCategory,
  type RecoveryMode,
  type ReminderSettings,
  type SavingsGoal,
  type SavingsTransaction,
  type TransactionType,
} from './types/savings';
import {
  addDaysToDateKey,
  calculateGoalMetrics,
  computeSavingsPreview,
  formatDisplayDate,
  formatINR,
  getGoalTransactions,
  getLocalDateKey,
} from './utils/formatters';
import {
  loadGoals,
  loadReminderSettings,
  saveGoals,
  saveReminderSettings,
} from './utils/storage';

type MobileTab = 'goals' | 'summary' | 'guide';
type StatusFilter = 'all' | 'active' | 'completed';

export default function App() {
  const [goals, setGoals] = useState<SavingsGoal[]>(() => loadGoals());
  const [reminder, setReminder] = useState<ReminderSettings>(() =>
    loadReminderSettings()
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('goals');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<GoalCategory | 'All'>('All');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const focusPanelRef = useRef<HTMLDivElement | null>(null);

  // Modals / Bottom Sheets state
  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [skipGoalId, setSkipGoalId] = useState<string | null>(null);
  const [customGoalId, setCustomGoalId] = useState<string | null>(null);
  const [historyGoalId, setHistoryGoalId] = useState<string | null>(null);
  const [deleteGoal, setDeleteGoal] = useState<SavingsGoal | null>(null);

  // Firebase Auth & Cloud Sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudSyncEnabled, setCloudSyncEnabled] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [syncAttempt, setSyncAttempt] = useState(0);
  const seededUidRef = useRef<string | null>(null);

  // Feedback toast & celebration confetti
  const [confettiKey, setConfettiKey] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!authReady) return;
    saveGoals(goals, user?.uid);
  }, [goals, authReady, user?.uid]);

  useEffect(() => {
    if (!authReady) return;
    saveReminderSettings(reminder, user?.uid);
  }, [reminder, authReady, user?.uid]);

  useEffect(() => {
    testFirestoreConnection();
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setGoals(loadGoals(firebaseUser?.uid));
      setReminder(loadReminderSettings(firebaseUser?.uid));
      setAuthReady(true);
      setCloudSyncEnabled(Boolean(firebaseUser));
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    let unsubscribeGoals: (() => void) | undefined;

    const startSync = async () => {
      const uid = user.uid;
      const localUserGoals = loadGoals(uid);

      const canAccessCloud = await saveUserProfile(user);
      if (!active) return;

      if (!canAccessCloud) {
        setCloudSyncEnabled(false);
        return;
      }

      setCloudSyncEnabled(true);

      const cloudReminder = await loadReminderFromFirestore(uid);
      if (active && cloudReminder) {
        setReminder(cloudReminder);
      }

      if (seededUidRef.current !== uid) {
        seededUidRef.current = uid;
        await seedCloudGoalsIfFirstLogin(uid, localUserGoals);
      }

      if (!active) return;

      unsubscribeGoals = subscribeUserGoals(
        uid,
        (cloudGoals) => {
          if (!active) return;
          setCloudSyncEnabled(true);
          setGoals(cloudGoals);
        },
        () => {
          if (!active) return;
          setCloudSyncEnabled(false);
        }
      );
    };

    void startSync();

    return () => {
      active = false;
      if (unsubscribeGoals) {
        unsubscribeGoals();
      }
    };
  }, [authReady, user, syncAttempt]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 4000);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const syncGoal = (goal: SavingsGoal) => {
    if (!user || !cloudSyncEnabled) return;
    void saveGoalToFirestore(user.uid, goal).catch(() => {
      setCloudSyncEnabled(false);
      showToast('Cloud sync failed — saved locally.');
    });
  };

  const handleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const firstName = result.user.displayName?.split(' ')[0] || 'there';
      showToast(`Welcome, ${firstName}! Your data is now saved to your Google account.`);
    } catch (error: unknown) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          `Add "${window.location.hostname}" to Firebase Console -> Authentication -> Settings -> Authorized domains.`
        );
      } else if (code === 'auth/operation-not-allowed') {
        setAuthError(
          'Enable the Google sign-in provider in Firebase Console -> Authentication -> Sign-in method.'
        );
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Browser blocked the Google sign-in popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        showToast('Google sign-in was cancelled.');
      } else {
        setAuthError('Could not complete Google sign-in right now. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCloudSyncEnabled(false);
      seededUidRef.current = null;
      showToast('Signed out. Switched back to guest storage on this device.');
    } catch {
      showToast('Could not sign out right now.');
    }
  };

  const goalsWithMetrics = useMemo(
    () =>
      goals.map((goal) => ({
        goal,
        metrics: calculateGoalMetrics(goal),
      })),
    [goals]
  );

  const totals = useMemo(() => {
    const totalSaved = goals.reduce((acc, g) => acc + g.savedAmount, 0);
    const activeItems = goalsWithMetrics.filter(
      (item) => !item.metrics.isCompleted
    );
    const totalDailyTarget = activeItems.reduce(
      (acc, item) => acc + item.metrics.dailyRate,
      0
    );
    const activeCount = activeItems.length;
    const completedCount = goalsWithMetrics.length - activeCount;
    const hasBacklog = activeItems.some((item) => item.goal.backlogAmount > 0);
    const allSavedToday =
      activeCount > 0 &&
      activeItems.every((item) => item.metrics.todayStatus === 'saved');
    return {
      totalSaved,
      totalDailyTarget,
      activeCount,
      completedCount,
      hasBacklog,
      allSavedToday,
    };
  }, [goals, goalsWithMetrics]);

  const filteredGoals = useMemo(() => {
    return goalsWithMetrics.filter(({ goal, metrics }) => {
      if (statusFilter === 'active' && metrics.isCompleted) return false;
      if (statusFilter === 'completed' && !metrics.isCompleted) return false;
      if (categoryFilter !== 'All' && goal.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [goalsWithMetrics, statusFilter, categoryFilter]);

  const activeGoalItem = useMemo(() => {
    if (selectedGoalId) {
      const explicit = filteredGoals.find((x) => x.goal.id === selectedGoalId);
      if (explicit) return explicit;
    }
    return (
      filteredGoals.find((x) => !x.metrics.isCompleted) ??
      filteredGoals[0] ??
      null
    );
  }, [filteredGoals, selectedGoalId]);

  const handleSelectGoal = (goalId: string) => {
    setSelectedGoalId(goalId);
    if (
      typeof window !== 'undefined' &&
      window.innerWidth < 1024 &&
      focusPanelRef.current
    ) {
      const rect = focusPanelRef.current.getBoundingClientRect();
      if (rect.top > window.innerHeight - 140) {
        focusPanelRef.current.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }
    }
  };

  const skipTargetItem = useMemo(
    () => goalsWithMetrics.find((x) => x.goal.id === skipGoalId) ?? null,
    [goalsWithMetrics, skipGoalId]
  );

  const customTargetItem = useMemo(
    () => goalsWithMetrics.find((x) => x.goal.id === customGoalId) ?? null,
    [goalsWithMetrics, customGoalId]
  );

  const handleToggleReminder = async () => {
    const nextEnabled = !reminder.enabled;
    if (
      nextEnabled &&
      typeof window !== 'undefined' &&
      'Notification' in window &&
      Notification.permission === 'default'
    ) {
      try {
        await Notification.requestPermission();
      } catch {
        // ignore if blocked in iframe
      }
    }
    const nextReminder = { ...reminder, enabled: nextEnabled };
    setReminder(nextReminder);
    if (user && cloudSyncEnabled) {
      void saveReminderToFirestore(user.uid, nextReminder);
    }
    showToast(
      nextEnabled
        ? 'Daily savings reminder enabled for 8:00 PM.'
        : 'Daily savings reminder paused.'
    );
  };

  const handleCreateOrUpdateGoal = (payload: {
    name: string;
    targetAmount: number;
    savedAmount: number;
    category: GoalCategory;
    targetDate: string;
  }) => {
    const preview = computeSavingsPreview(
      payload.targetAmount,
      payload.savedAmount,
      payload.targetDate
    );

    if (editingGoal) {
      const wasCompleted = editingGoal.savedAmount >= editingGoal.targetAmount;
      const nowCompleted = payload.savedAmount >= payload.targetAmount;
      const existingTx = getGoalTransactions(editingGoal);
      const savedDelta = payload.savedAmount - editingGoal.savedAmount;
      const nextTx: SavingsTransaction[] =
        savedDelta > 0
          ? [
              {
                id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: 'custom',
                amount: savedDelta,
                dateKey: getLocalDateKey(),
                timestamp: new Date().toISOString(),
                note: 'Manual balance update',
              },
              ...existingTx,
            ]
          : existingTx;

      const updatedGoal: SavingsGoal = {
        ...editingGoal,
        name: payload.name,
        targetAmount: payload.targetAmount,
        savedAmount: payload.savedAmount,
        category: payload.category,
        targetDate: payload.targetDate,
        baselineDailyRate: preview.dailyRate,
        backlogAmount: 0,
        transactions: nextTx,
        completedAt: nowCompleted
          ? editingGoal.completedAt ?? new Date().toISOString()
          : undefined,
      };

      setGoals((prev) =>
        prev.map((g) => (g.id === editingGoal.id ? updatedGoal : g))
      );
      syncGoal(updatedGoal);
      if (!wasCompleted && nowCompleted) {
        setConfettiKey((k) => k + 1);
      }
      showToast(`Updated "${payload.name}".`);
    } else {
      const nowCompleted = payload.savedAmount >= payload.targetAmount;
      const todayKey = getLocalDateKey();
      const initialTx: SavingsTransaction[] =
        payload.savedAmount > 0
          ? [
              {
                id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                type: 'initial',
                amount: payload.savedAmount,
                dateKey: todayKey,
                timestamp: new Date().toISOString(),
                note: 'Initial saved amount',
              },
            ]
          : [];
      const newGoal: SavingsGoal = {
        id: `goal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: payload.name,
        targetAmount: payload.targetAmount,
        savedAmount: payload.savedAmount,
        category: payload.category,
        targetDate: payload.targetDate,
        createdAt: todayKey,
        baselineDailyRate: preview.dailyRate,
        backlogAmount: 0,
        skippedCount: 0,
        history: {},
        transactions: initialTx,
        completedAt: nowCompleted ? new Date().toISOString() : undefined,
      };
      setGoals((prev) => [newGoal, ...prev]);
      setSelectedGoalId(newGoal.id);
      syncGoal(newGoal);
      if (nowCompleted) {
        setConfettiKey((k) => k + 1);
      }
      showToast(`Added "${payload.name}" to your wishlist.`);
    }

    setFormOpen(false);
    setEditingGoal(null);
  };

  const applyDeposit = (
    goalId: string,
    rawAmount: number,
    txType: TransactionType,
    clearBacklog = false
  ) => {
    const todayKey = getLocalDateKey();
    const nowIso = new Date().toISOString();
    let celebrationName: string | null = null;
    let appliedAmount = 0;

    let updatedGoal: SavingsGoal | null = null;
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;

        const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
        const deposit = Math.min(remaining, Math.max(0, Math.round(rawAmount)));
        appliedAmount = deposit;

        const newSaved = goal.savedAmount + deposit;
        const justCompleted =
          goal.savedAmount < goal.targetAmount && newSaved >= goal.targetAmount;
        if (justCompleted) {
          celebrationName = goal.name;
        }

        const existingToday = goal.history[todayKey];
        const prevTodayAmount =
          existingToday?.status === 'saved' ? existingToday.amount : 0;

        const nextBacklog = clearBacklog
          ? 0
          : Math.max(0, goal.backlogAmount - deposit);

        const existingTx = getGoalTransactions(goal);
        const nextTx: SavingsTransaction[] =
          deposit > 0
            ? [
                {
                  id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                  type: txType,
                  amount: deposit,
                  dateKey: todayKey,
                  timestamp: nowIso,
                },
                ...existingTx,
              ]
            : existingTx;

        updatedGoal = {
          ...goal,
          savedAmount: newSaved,
          backlogAmount: nextBacklog,
          completedAt: justCompleted ? nowIso : goal.completedAt,
          transactions: nextTx,
          history: {
            ...goal.history,
            [todayKey]: {
              status: 'saved',
              amount: prevTodayAmount + deposit,
              updatedAt: nowIso,
            },
          },
        };
        return updatedGoal;
      })
    );
    if (updatedGoal) {
      syncGoal(updatedGoal);
    }

    if (celebrationName) {
      setConfettiKey((k) => k + 1);
      showToast(`Goal achieved! "${celebrationName}" is 100% funded.`);
    } else if (appliedAmount > 0) {
      showToast(
        clearBacklog
          ? `Caught up with ${formatINR(appliedAmount)} saved today.`
          : `Saved ${formatINR(appliedAmount)} today.`
      );
    }
  };

  const handleSaveToday = (goalId: string) => {
    const item = goalsWithMetrics.find((x) => x.goal.id === goalId);
    if (!item || item.metrics.isCompleted) return;
    applyDeposit(goalId, item.metrics.dailyRate, 'daily', false);
  };

  const handleCustomDeposit = (goalId: string, amount: number) => {
    applyDeposit(goalId, amount, 'custom', false);
    setCustomGoalId(null);
  };

  const handleClearBacklog = (goalId: string) => {
    const item = goalsWithMetrics.find((x) => x.goal.id === goalId);
    if (!item || item.metrics.isCompleted) return;
    const catchUpAmount =
      item.goal.backlogAmount > 0
        ? item.goal.backlogAmount
        : item.metrics.dailyRate;
    applyDeposit(goalId, catchUpAmount, 'catchup', true);
    setSkipGoalId(null);
  };

  const handleSkipToday = (goalId: string, mode: RecoveryMode) => {
    const todayKey = getLocalDateKey();
    const nowIso = new Date().toISOString();
    const item = goalsWithMetrics.find((x) => x.goal.id === goalId);
    if (!item) return;

    const alreadySkippedToday = item.goal.history[todayKey]?.status === 'skipped';

    let updatedGoal: SavingsGoal | null = null;
    setGoals((prev) =>
      prev.map((goal) => {
        if (goal.id !== goalId) return goal;

        const existingTx = getGoalTransactions(goal);
        const skipTx: SavingsTransaction = {
          id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          type: 'skip',
          amount: 0,
          dateKey: todayKey,
          timestamp: nowIso,
          note: mode === 'extend' ? 'Extended +1 day' : 'Auto catch-up',
        };
        const nextTx = alreadySkippedToday ? existingTx : [skipTx, ...existingTx];

        if (mode === 'extend') {
          const nextDate = addDaysToDateKey(goal.targetDate, 1);
          updatedGoal = {
            ...goal,
            targetDate: nextDate,
            skippedCount: alreadySkippedToday
              ? goal.skippedCount
              : goal.skippedCount + 1,
            transactions: nextTx,
            history: {
              ...goal.history,
              [todayKey]: {
                status: 'skipped',
                amount: 0,
                note: 'Extended +1 day',
                updatedAt: nowIso,
              },
            },
          };
          return updatedGoal;
        }

        // Auto Catch-Up Mode: keep targetDate, record missed daily amount in backlog
        const missedAmount = alreadySkippedToday ? 0 : item.metrics.dailyRate;
        updatedGoal = {
          ...goal,
          backlogAmount: goal.backlogAmount + missedAmount,
          skippedCount: alreadySkippedToday
            ? goal.skippedCount
            : goal.skippedCount + 1,
          transactions: nextTx,
          history: {
            ...goal.history,
            [todayKey]: {
              status: 'skipped',
              amount: 0,
              note: 'Auto catch-up',
              updatedAt: nowIso,
            },
          },
        };
        return updatedGoal;
      })
    );
    if (updatedGoal) {
      syncGoal(updatedGoal);
    }

    setSkipGoalId(null);
    if (mode === 'extend') {
      showToast(
        `Target date moved to ${formatDisplayDate(
          addDaysToDateKey(item.goal.targetDate, 1)
        )}. Daily rate unchanged.`
      );
    } else {
      showToast(
        `Skipped today. New pace: ${formatINR(item.metrics.projectedCatchUpRate)}/day.`
      );
    }
  };

  const handleConfirmDelete = (goalId: string) => {
    const targetName = deleteGoal?.name ?? 'Goal';
    setGoals((prev) => prev.filter((g) => g.id !== goalId));
    if (user && cloudSyncEnabled) {
      void deleteGoalFromFirestore(user.uid, goalId).catch(() => {
        setCloudSyncEnabled(false);
      });
    }
    setDeleteGoal(null);
    showToast(`Deleted "${targetName}".`);
  };

  const openAddGoal = () => {
    setEditingGoal(null);
    setFormOpen(true);
  };

  const openEditGoal = (goal: SavingsGoal) => {
    setEditingGoal(goal);
    setFormOpen(true);
  };

  return (
    <div className="min-h-screen bg-[#F4FAF7] text-slate-900 overflow-x-hidden">
      <ConfettiBurst triggerKey={confettiKey} />

      {/* Sticky Top Header (Clean fintech header on mobile + 3-zone header on desktop) */}
      <header className="sticky top-0 z-30 border-b border-emerald-950/5 bg-[#F4FAF7]/90 backdrop-blur-md md:bg-white/95 md:border-slate-200">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          {/* Primary Bar Row */}
          <div className="flex h-13 items-center justify-between gap-3 md:h-16 md:gap-8">
            {/* Zone 1: Brand Logo & Wordmark */}
            <button
              type="button"
              onClick={() => setMobileTab('goals')}
              aria-label="SaveBit Home"
              className="flex items-center gap-2 whitespace-nowrap shrink-0 text-left focus:outline-none"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center overflow-hidden rounded-xl shadow-2xs ring-1 ring-emerald-600/15">
                <img
                  src="/assets/aistudio/image_30234182.png"
                  alt="SaveBit logo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full scale-[1.55] object-cover"
                />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-emerald-700 md:text-xl md:text-slate-900">
                SaveBit
              </span>
            </button>

            {/* Zone 2: Desktop Single-Line Navigation */}
            <nav
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
              aria-label="Primary sections"
            >
              <button
                type="button"
                onClick={() => setMobileTab('goals')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  mobileTab === 'goals'
                    ? 'text-slate-900 font-semibold underline decoration-emerald-600 decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Wishlist Goals
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('summary')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  mobileTab === 'summary'
                    ? 'text-slate-900 font-semibold underline decoration-emerald-600 decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                Savings Summary
              </button>
              <button
                type="button"
                onClick={() => setMobileTab('guide')}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors ${
                  mobileTab === 'guide'
                    ? 'text-slate-900 font-semibold underline decoration-emerald-600 decoration-2 underline-offset-8'
                    : 'hover:text-slate-900'
                }`}
              >
                How It Works
              </button>
              <button
                type="button"
                onClick={handleToggleReminder}
                aria-pressed={reminder.enabled}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 transition-colors ${
                  reminder.enabled
                    ? 'text-emerald-700 font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {reminder.enabled ? (
                  <Bell className="h-4 w-4 text-emerald-600" />
                ) : (
                  <BellOff className="h-4 w-4 text-slate-400" />
                )}
                <span>{reminder.enabled ? 'Reminder On' : 'Daily Reminder'}</span>
              </button>
            </nav>

            {/* Zone 3: Mobile Remind Switch + Login / Desktop Account + Add Goal */}
            <div className="flex items-center gap-2 shrink-0 md:gap-3">
              <button
                type="button"
                onClick={handleToggleReminder}
                aria-pressed={reminder.enabled}
                aria-label="Toggle daily savings reminder"
                className="flex min-h-[38px] items-center gap-2 rounded-full border border-slate-200/90 bg-white pl-2.5 pr-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 md:hidden whitespace-nowrap"
              >
                {reminder.enabled ? (
                  <Bell className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Bell className="h-3.5 w-3.5 text-slate-500" />
                )}
                <span>Remind</span>
                <span
                  aria-hidden="true"
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    reminder.enabled ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                      reminder.enabled ? 'translate-x-[18px]' : 'translate-x-[3px]'
                    }`}
                  />
                </span>
              </button>

              {user ? (
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  aria-label="Open SaveBit account settings"
                  className="flex min-h-[38px] items-center gap-2 rounded-full border border-slate-200 bg-white px-2 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 md:min-h-[40px] md:rounded-xl md:px-3"
                >
                  {user.photoURL ? (
                    <img
                      src={user.photoURL}
                      alt={user.displayName || 'User'}
                      referrerPolicy="no-referrer"
                      className="h-6 w-6 rounded-full object-cover md:h-5 md:w-5"
                    />
                  ) : (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white md:h-5 md:w-5">
                      {(user.displayName?.[0] || user.email?.[0] || 'U').toUpperCase()}
                    </span>
                  )}
                  <span className="hidden max-w-[110px] truncate sm:inline">
                    {user.displayName?.split(' ')[0] || 'Account'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  aria-label="Continue with Google"
                  className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0 md:min-h-[40px] md:rounded-xl md:px-3.5 md:text-sm"
                >
                  <GoogleIcon className="h-4 w-4 shrink-0" />
                  <span className="hidden sm:inline">
                    {authBusy ? 'Signing in...' : 'Google Login'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={openAddGoal}
                className="hidden md:inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 text-sm font-semibold text-white shadow-xs transition-all hover:from-emerald-600 hover:to-teal-700 whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Add Goal</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-5 pb-mobile-nav md:px-6 md:pt-8">
        {/* Google Login Banner when signed out */}
        {authReady && !user && (
          <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="font-display text-sm font-bold text-slate-900 sm:text-base">
                  Save your goals across all your devices
                </div>
                <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                  Sign in with Google so every user&apos;s wishlist, streaks, and daily INR savings stay saved.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignIn}
                disabled={authBusy}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-900 shadow-2xs transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap"
              >
                <GoogleIcon className="h-4 w-4 shrink-0" />
                <span>{authBusy ? 'Signing in...' : 'Continue with Google'}</span>
              </button>
            </div>
            {authError && (
              <div className="mt-3 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
                <span>{authError}</span>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(window.location.hostname);
                    showToast(`Copied "${window.location.hostname}"`);
                  }}
                  className="w-fit shrink-0 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap"
                >
                  Copy Domain
                </button>
              </div>
            )}
          </div>
        )}

        {/* Desktop Summary Banner / How It Works / Goals */}
        {mobileTab === 'guide' ? (
          <section aria-label="How SaveBit Works">
            <HowItWorksView
              onAddGoal={openAddGoal}
              onGoToGoals={() => setMobileTab('goals')}
            />
          </section>
        ) : mobileTab === 'summary' ? (
          <section aria-label="Savings Summary">
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Savings Summary
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Your INR wishlist overview, daily commitment, and category progress.
                </p>
              </div>
            </div>
            <SummaryView
              items={goalsWithMetrics}
              onSelectGoalForCustom={(id) => setCustomGoalId(id)}
            />
          </section>
        ) : (
          <section aria-label="Wishlist Goals">
            {/* Two-Card Top KPI Summary Strip (matches clean fintech hero cards on mobile & expands cleanly on desktop) */}
            <div className="mb-4 grid grid-cols-2 gap-3 md:mb-6 md:grid-cols-3 md:gap-4">
              <div className="relative overflow-hidden rounded-2xl border border-emerald-950/5 bg-white p-4 shadow-[0_4px_18px_-4px_rgba(16,185,129,0.1)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-5 -right-5 h-16 w-16 rounded-full bg-emerald-50"
                />
                <div className="relative">
                  <div className="text-xs font-medium text-slate-500">
                    Total Saved
                  </div>
                  <div className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                    {formatINR(totals.totalSaved)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {totals.activeCount}{' '}
                    {totals.activeCount === 1 ? 'goal' : 'goals'} in progress
                  </div>
                </div>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-emerald-950/5 bg-white p-4 shadow-[0_4px_18px_-4px_rgba(16,185,129,0.1)]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-5 -right-5 h-16 w-16 rounded-full bg-emerald-50"
                />
                <div className="relative">
                  <div className="text-xs font-medium text-slate-500">
                    Daily Target
                  </div>
                  <div className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                    {formatINR(totals.totalDailyTarget)}
                  </div>
                  <div
                    className={`mt-1 text-xs font-semibold ${
                      totals.hasBacklog
                        ? 'text-amber-600'
                        : 'text-emerald-600'
                    }`}
                  >
                    {totals.allSavedToday
                      ? 'All saved today'
                      : totals.hasBacklog
                      ? 'Catch-up active'
                      : 'On track today'}
                  </div>
                </div>
              </div>

              <div className="relative hidden overflow-hidden rounded-2xl border border-emerald-950/5 bg-white p-4 shadow-[0_4px_18px_-4px_rgba(16,185,129,0.1)] md:block">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-5 -right-5 h-16 w-16 rounded-full bg-emerald-50"
                />
                <div className="relative">
                  <div className="text-xs font-medium text-slate-500">
                    Wishlist Goals
                  </div>
                  <div className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-3xl">
                    {totals.activeCount} / {totals.completedCount}
                  </div>
                  <div className="mt-1 text-xs text-slate-500">
                    Active / Achieved
                  </div>
                </div>
              </div>
            </div>

            {/* Filter Toolbar */}
            <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              {/* Status Segmented Control */}
              <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-emerald-950/5 bg-white p-1 shadow-2xs">
                {(
                  [
                    { key: 'all', label: `All (${goals.length})` },
                    { key: 'active', label: `Active (${totals.activeCount})` },
                    { key: 'completed', label: `Done (${totals.completedCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setStatusFilter(tab.key)}
                    className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      statusFilter === tab.key
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Category Filter Strip */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {(['All', ...GOAL_CATEGORIES] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`min-h-[34px] shrink-0 rounded-lg border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      categoryFilter === cat
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                        : 'border-slate-200/80 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Goals Feed + Focused 7-Day Saving Streak Panel */}
            {filteredGoals.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-emerald-300 bg-white px-6 py-12 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Target className="h-6 w-6" />
                </div>
                <h2 className="mt-4 font-display text-lg font-bold text-slate-900">
                  {goals.length === 0
                    ? 'Add your first INR wishlist goal'
                    : 'No goals match this filter'}
                </h2>
                <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                  {goals.length === 0
                    ? 'Pick something you want to buy, set your target date, and see how little you need to save each day.'
                    : 'Switch filters or add a new wishlist item to start saving.'}
                </p>
                <div className="mt-5 flex justify-center gap-3">
                  {goals.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setStatusFilter('all');
                        setCategoryFilter('All');
                      }}
                      className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Show All Goals
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAddGoal}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 text-sm font-semibold text-white hover:from-emerald-600 hover:to-teal-700"
                  >
                    <Plus className="h-4 w-4" />
                    Add Goal
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start lg:gap-6">
                <div className="space-y-3 lg:col-span-7">
                  {filteredGoals.map(({ goal, metrics }) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      metrics={metrics}
                      isSelected={activeGoalItem?.goal.id === goal.id}
                      onSelect={handleSelectGoal}
                      onEdit={openEditGoal}
                      onDelete={(g) => setDeleteGoal(g)}
                      onOpenHistory={(id) => setHistoryGoalId(id)}
                    />
                  ))}
                </div>

                {activeGoalItem && (
                  <div
                    ref={focusPanelRef}
                    className="lg:col-span-5 lg:sticky lg:top-24"
                  >
                    <GoalFocusPanel
                      goal={activeGoalItem.goal}
                      metrics={activeGoalItem.metrics}
                      onSaveToday={handleSaveToday}
                      onOpenCustom={(id) => setCustomGoalId(id)}
                      onOpenSkip={(id) => setSkipGoalId(id)}
                      onClearBacklog={handleClearBacklog}
                      onOpenHistory={(id) => setHistoryGoalId(id)}
                      onEdit={openEditGoal}
                      onCelebrate={() => setConfettiKey((k) => k + 1)}
                    />
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Toast Feedback Banner */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-slate-900 px-4 py-2.5 text-center text-xs font-semibold text-white shadow-lg md:bottom-6 md:text-sm max-w-[90vw]"
        >
          {toastMessage}
        </div>
      )}

      {/* Thumb-Friendly Fixed Bottom Navigation Bar (<768px) */}
      <nav
        aria-label="Mobile Navigation"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/80 bg-white/95 backdrop-blur-md safe-bottom md:hidden"
      >
        <div className="mx-auto grid h-14 max-w-md grid-cols-5 items-center px-1">
          <button
            type="button"
            onClick={() => setMobileTab('goals')}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              mobileTab === 'goals'
                ? 'text-emerald-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {mobileTab === 'goals' && (
              <span
                aria-hidden="true"
                className="absolute top-0 h-[3px] w-8 rounded-b-full bg-emerald-500"
              />
            )}
            <Target className="h-5 w-5" />
            <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
              Goals
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('guide')}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              mobileTab === 'guide'
                ? 'text-emerald-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {mobileTab === 'guide' && (
              <span
                aria-hidden="true"
                className="absolute top-0 h-[3px] w-8 rounded-b-full bg-emerald-500"
              />
            )}
            <BookOpen className="h-5 w-5" />
            <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
              Guide
            </span>
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={openAddGoal}
              aria-label="Add Goal"
              className="-mt-5 flex h-13 w-13 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-600/30 ring-4 ring-[#F4FAF7] transition-transform active:scale-95"
            >
              <Plus className="h-6 w-6 stroke-[2.5]" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileTab('summary')}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              mobileTab === 'summary'
                ? 'text-emerald-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {mobileTab === 'summary' && (
              <span
                aria-hidden="true"
                className="absolute top-0 h-[3px] w-8 rounded-b-full bg-emerald-500"
              />
            )}
            <BarChart3 className="h-5 w-5" />
            <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
              Summary
            </span>
          </button>

          <button
            type="button"
            onClick={() => (user ? setAccountOpen(true) : void handleSignIn())}
            className={`relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl transition-colors ${
              user
                ? 'text-emerald-700'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {user ? (
              <UserCheck className="h-5 w-5" />
            ) : (
              <GoogleIcon className="h-5 w-5" />
            )}
            <span className="text-[10px] font-semibold leading-none whitespace-nowrap">
              {user ? 'Account' : 'Login'}
            </span>
          </button>
        </div>
      </nav>

      {/* Bottom-Sheet / Desktop Modals */}
      <GoalFormSheet
        open={formOpen}
        editingGoal={editingGoal}
        onClose={() => {
          setFormOpen(false);
          setEditingGoal(null);
        }}
        onSave={handleCreateOrUpdateGoal}
      />

      <SkipTodaySheet
        open={skipGoalId !== null}
        goal={skipTargetItem?.goal ?? null}
        metrics={skipTargetItem?.metrics ?? null}
        onClose={() => setSkipGoalId(null)}
        onSelectSkipMode={handleSkipToday}
        onClearBacklog={handleClearBacklog}
      />

      <CustomAmountSheet
        open={customGoalId !== null}
        goal={customTargetItem?.goal ?? null}
        metrics={customTargetItem?.metrics ?? null}
        onClose={() => setCustomGoalId(null)}
        onDeposit={handleCustomDeposit}
      />

      <DeleteConfirmSheet
        open={deleteGoal !== null}
        goal={deleteGoal}
        onClose={() => setDeleteGoal(null)}
        onConfirmDelete={handleConfirmDelete}
      />

      <HistorySheet
        open={historyGoalId !== null}
        goal={goals.find((g) => g.id === historyGoalId) ?? null}
        onClose={() => setHistoryGoalId(null)}
      />

      <AccountSheet
        open={accountOpen}
        user={user}
        cloudSyncEnabled={cloudSyncEnabled}
        goalsCount={goals.length}
        onClose={() => setAccountOpen(false)}
        onRetrySync={() => {
          seededUidRef.current = null;
          setSyncAttempt((n) => n + 1);
          showToast('Checking Firestore cloud sync...');
        }}
        onSignOut={handleSignOut}
      />
    </div>
  );
}
