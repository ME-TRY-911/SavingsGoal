import type { ReminderSettings, SavingsGoal } from '../types/savings';
import { addDaysToDateKey, addMonthsToToday, getLocalDateKey } from './formatters';

const GUEST_GOALS_KEY = 'sanchay_wishlist_goals_v1';
const GUEST_REMINDER_KEY = 'sanchay_reminder_settings_v1';

function getGoalsKey(uid?: string | null): string {
  return uid ? `savebit_goals_${uid}_v1` : GUEST_GOALS_KEY;
}

function getReminderKey(uid?: string | null): string {
  return uid ? `savebit_reminder_${uid}_v1` : GUEST_REMINDER_KEY;
}

export function buildStarterGoals(): SavingsGoal[] {
  const today = getLocalDateKey();
  const d1 = addDaysToDateKey(today, -1);
  const d2 = addDaysToDateKey(today, -2);
  const d3 = addDaysToDateKey(today, -3);
  const d4 = addDaysToDateKey(today, -4);
  const d5 = addDaysToDateKey(today, -5);

  return [
    {
      id: 'goal-macbook-air',
      name: 'MacBook Air M4',
      targetAmount: 114900,
      savedAmount: 42500,
      category: 'Gadgets',
      targetDate: addMonthsToToday(6),
      createdAt: addDaysToDateKey(today, -14),
      baselineDailyRate: 395,
      backlogAmount: 0,
      skippedCount: 1,
      history: {
        [d5]: { status: 'saved', amount: 400, updatedAt: new Date().toISOString() },
        [d4]: { status: 'saved', amount: 400, updatedAt: new Date().toISOString() },
        [d3]: { status: 'skipped', amount: 0, note: 'Extended', updatedAt: new Date().toISOString() },
        [d2]: { status: 'saved', amount: 400, updatedAt: new Date().toISOString() },
        [d1]: { status: 'saved', amount: 400, updatedAt: new Date().toISOString() },
      },
    },
    {
      id: 'goal-goa-trip',
      name: 'Goa Winter Getaway',
      targetAmount: 35000,
      savedAmount: 21500,
      category: 'Travel',
      targetDate: addMonthsToToday(1),
      createdAt: addDaysToDateKey(today, -10),
      baselineDailyRate: 410,
      backlogAmount: 410,
      skippedCount: 1,
      history: {
        [d4]: { status: 'saved', amount: 410, updatedAt: new Date().toISOString() },
        [d3]: { status: 'saved', amount: 410, updatedAt: new Date().toISOString() },
        [d2]: { status: 'skipped', amount: 0, note: 'Catch-up mode', updatedAt: new Date().toISOString() },
        [d1]: { status: 'saved', amount: 450, updatedAt: new Date().toISOString() },
      },
    },
    {
      id: 'goal-hunter-350',
      name: 'Royal Enfield Hunter 350',
      targetAmount: 175000,
      savedAmount: 55000,
      category: 'Vehicle',
      targetDate: addMonthsToToday(12),
      createdAt: addDaysToDateKey(today, -20),
      baselineDailyRate: 329,
      backlogAmount: 0,
      skippedCount: 0,
      history: {
        [d3]: { status: 'saved', amount: 350, updatedAt: new Date().toISOString() },
        [d2]: { status: 'saved', amount: 350, updatedAt: new Date().toISOString() },
        [d1]: { status: 'saved', amount: 350, updatedAt: new Date().toISOString() },
      },
    },
  ];
}

export function loadGoals(uid?: string | null): SavingsGoal[] {
  try {
    const key = getGoalsKey(uid);
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      if (uid) {
        // Carry over guest goals on first sign-in on this device if present
        const guestRaw = window.localStorage.getItem(GUEST_GOALS_KEY);
        if (guestRaw) {
          const guestParsed = JSON.parse(guestRaw);
          if (Array.isArray(guestParsed)) {
            saveGoals(guestParsed, uid);
            return guestParsed;
          }
        }
      }
      const seeded = buildStarterGoals();
      saveGoals(seeded, uid);
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
    // ignore storage read failures
  }
  return buildStarterGoals();
}

export function saveGoals(goals: SavingsGoal[], uid?: string | null): void {
  try {
    window.localStorage.setItem(getGoalsKey(uid), JSON.stringify(goals));
  } catch {
    // ignore storage write failures
  }
}

export function loadReminderSettings(uid?: string | null): ReminderSettings {
  try {
    const raw = window.localStorage.getItem(getReminderKey(uid));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed?.enabled === 'boolean') {
        return {
          enabled: parsed.enabled,
          time: typeof parsed.time === 'string' ? parsed.time : '20:00',
        };
      }
    }
  } catch {
    // ignore
  }
  return { enabled: false, time: '20:00' };
}

export function saveReminderSettings(
  settings: ReminderSettings,
  uid?: string | null
): void {
  try {
    window.localStorage.setItem(getReminderKey(uid), JSON.stringify(settings));
  } catch {
    // ignore
  }
}
