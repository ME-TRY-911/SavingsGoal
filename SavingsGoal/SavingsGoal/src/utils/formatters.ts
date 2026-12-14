import type {
  DayStatus,
  GoalMetrics,
  SavingsGoal,
  SavingsTransaction,
} from '../types/savings';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrNumberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return inrFormatter.format(safe);
}

export function formatINRNumber(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.max(0, Math.round(amount)) : 0;
  return inrNumberFormatter.format(safe);
}

export function parseNumericInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  const parsed = Number.parseInt(digits, 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map((n) => Number.parseInt(n, 10));
  if (!y || !m || !d) return new Date();
  return new Date(y, m - 1, d, 0, 0, 0, 0);
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + days);
  return getLocalDateKey(date);
}

export function addMonthsToToday(months: number): string {
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth() + months, now.getDate());
  return getLocalDateKey(target);
}

export function formatDisplayDate(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatShortDayLabel(dateKey: string): {
  weekday: string;
  shortWeekday: string;
  dayNum: string;
  isToday: boolean;
} {
  const date = parseLocalDateKey(dateKey);
  const todayKey = getLocalDateKey();
  return {
    weekday: date.toLocaleDateString('en-IN', { weekday: 'narrow' }),
    shortWeekday: date.toLocaleDateString('en-IN', { weekday: 'short' }),
    dayNum: String(date.getDate()),
    isToday: dateKey === todayKey,
  };
}

export function getLast7DateKeys(): string[] {
  const today = new Date();
  const keys: string[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - i);
    keys.push(getLocalDateKey(d));
  }
  return keys;
}

export function getCalendarDaysLeft(targetDateKey: string, fromDateKey: string = getLocalDateKey()): number {
  const target = parseLocalDateKey(targetDateKey);
  const from = parseLocalDateKey(fromDateKey);
  const diffMs = target.getTime() - from.getTime();
  const diffDays = Math.ceil(diffMs / 86_400_000);
  return Math.max(1, diffDays);
}

export function computeSavingsPreview(
  targetAmount: number,
  savedAmount: number,
  targetDateKey: string
): {
  remainingAmount: number;
  daysLeft: number;
  dailyRate: number;
  weeklyRate: number;
  monthlyRate: number;
  isFunded: boolean;
} {
  const safeTarget = Math.max(0, targetAmount);
  const safeSaved = Math.max(0, savedAmount);
  const remainingAmount = Math.max(0, safeTarget - safeSaved);
  const daysLeft = getCalendarDaysLeft(targetDateKey);
  const isFunded = safeTarget > 0 && remainingAmount === 0;
  const dailyRate = remainingAmount > 0 ? Math.ceil(remainingAmount / daysLeft) : 0;
  const weeklyRate = remainingAmount > 0 ? Math.min(remainingAmount, dailyRate * 7) : 0;
  const monthlyRate = remainingAmount > 0 ? Math.min(remainingAmount, dailyRate * 30) : 0;

  return {
    remainingAmount,
    daysLeft,
    dailyRate,
    weeklyRate,
    monthlyRate,
    isFunded,
  };
}

export function calculateStreak(history: Record<string, { status: 'saved' | 'skipped' }>): number {
  const todayKey = getLocalDateKey();
  let streak = 0;
  let offset = 0;

  // If today isn't logged yet, streak continues from yesterday
  if (!history[todayKey]) {
    offset = 1;
  } else if (history[todayKey].status === 'skipped') {
    return 0;
  }

  while (offset < 3650) {
    const key = addDaysToDateKey(todayKey, -offset);
    const entry = history[key];
    if (entry && entry.status === 'saved') {
      streak += 1;
      offset += 1;
    } else {
      break;
    }
  }

  return streak;
}

export function calculateGoalMetrics(goal: SavingsGoal): GoalMetrics {
  const todayKey = getLocalDateKey();
  const remainingAmount = Math.max(0, goal.targetAmount - goal.savedAmount);
  const isCompleted = goal.targetAmount > 0 && remainingAmount === 0;
  const progressPercent =
    goal.targetAmount > 0
      ? Math.min(100, Math.round((goal.savedAmount / goal.targetAmount) * 100))
      : 0;

  const todayEntry = goal.history[todayKey];
  const todayStatus: DayStatus = todayEntry ? todayEntry.status : 'pending';

  const calendarDaysLeft = getCalendarDaysLeft(goal.targetDate, todayKey);
  // If today is already saved or skipped, remaining future saving days start tomorrow
  const effectiveDaysLeft =
    todayStatus === 'pending' ? calendarDaysLeft : Math.max(1, calendarDaysLeft - 1);

  const dailyRate = isCompleted
    ? 0
    : Math.min(remainingAmount, Math.max(1, Math.ceil(remainingAmount / effectiveDaysLeft)));
  const weeklyRate = isCompleted ? 0 : Math.min(remainingAmount, dailyRate * 7);
  const monthlyRate = isCompleted ? 0 : Math.min(remainingAmount, dailyRate * 30);

  const baseline = goal.baselineDailyRate > 0 ? goal.baselineDailyRate : dailyRate;
  const rateDeltaVsBaseline = isCompleted ? 0 : dailyRate - baseline;

  // Projected catch-up rate if user skips today without extending targetDate
  const daysAfterSkip = Math.max(1, calendarDaysLeft - 1);
  const projectedCatchUpRate = isCompleted
    ? 0
    : Math.min(remainingAmount, Math.max(1, Math.ceil(remainingAmount / daysAfterSkip)));
  const projectedCatchUpDelta = projectedCatchUpRate - baseline;

  const extendedTargetDate = addDaysToDateKey(goal.targetDate, 1);
  const streak = calculateStreak(goal.history);

  return {
    remainingAmount,
    progressPercent,
    isCompleted,
    calendarDaysLeft,
    effectiveDaysLeft,
    dailyRate,
    weeklyRate,
    monthlyRate,
    todayStatus,
    streak,
    rateDeltaVsBaseline,
    projectedCatchUpRate,
    projectedCatchUpDelta,
    extendedTargetDate,
  };
}

export function formatTransactionTime(isoString: string, dateKey: string): string {
  const datePart = formatDisplayDate(dateKey);
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return datePart;
  }
  const timePart = parsed.toLocaleTimeString('en-IN', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} · ${timePart}`;
}

export function getGoalTransactions(goal: SavingsGoal): SavingsTransaction[] {
  if (Array.isArray(goal.transactions) && goal.transactions.length > 0) {
    return [...goal.transactions].sort((a, b) =>
      b.timestamp.localeCompare(a.timestamp)
    );
  }

  const derived: SavingsTransaction[] = [];
  let historySavedTotal = 0;

  Object.entries(goal.history || {}).forEach(([dateKey, entry]) => {
    if (entry.status === 'saved' && entry.amount > 0) {
      historySavedTotal += entry.amount;
      derived.push({
        id: `hist-${goal.id}-${dateKey}`,
        type: 'daily',
        amount: entry.amount,
        dateKey,
        timestamp: entry.updatedAt || `${dateKey}T12:00:00.000Z`,
        note: entry.note,
      });
    } else if (entry.status === 'skipped') {
      derived.push({
        id: `hist-${goal.id}-${dateKey}`,
        type: 'skip',
        amount: 0,
        dateKey,
        timestamp: entry.updatedAt || `${dateKey}T12:00:00.000Z`,
        note: entry.note || 'Skipped (Kal Save Karunga)',
      });
    }
  });

  const priorSaved = Math.max(0, goal.savedAmount - historySavedTotal);
  if (priorSaved > 0) {
    const fallbackDateKey = goal.createdAt || getLocalDateKey();
    derived.push({
      id: `init-${goal.id}`,
      type: 'initial',
      amount: priorSaved,
      dateKey: fallbackDateKey,
      timestamp: `${fallbackDateKey}T09:00:00.000Z`,
      note: 'Initial / earlier savings',
    });
  }

  return derived.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
}

