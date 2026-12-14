export type GoalCategory =
  | 'Gadgets'
  | 'Travel'
  | 'Vehicle'
  | 'Home'
  | 'Fashion'
  | 'Other';

export const GOAL_CATEGORIES: GoalCategory[] = [
  'Gadgets',
  'Travel',
  'Vehicle',
  'Home',
  'Fashion',
  'Other',
];

export type DayStatus = 'saved' | 'skipped' | 'pending';

export type RecoveryMode = 'catchup' | 'extend';

export type TransactionType =
  | 'daily'
  | 'custom'
  | 'catchup'
  | 'initial'
  | 'skip';

export interface SavingsTransaction {
  id: string;
  type: TransactionType;
  amount: number;
  dateKey: string; // YYYY-MM-DD
  timestamp: string; // ISO string
  note?: string;
}

export interface DayLogEntry {
  status: 'saved' | 'skipped';
  amount: number;
  note?: string;
  updatedAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  category: GoalCategory;
  targetDate: string; // YYYY-MM-DD local date string
  createdAt: string;
  baselineDailyRate: number;
  backlogAmount: number;
  skippedCount: number;
  history: Record<string, DayLogEntry>; // key: YYYY-MM-DD
  transactions?: SavingsTransaction[];
  completedAt?: string;
}

export interface GoalMetrics {
  remainingAmount: number;
  progressPercent: number;
  isCompleted: boolean;
  calendarDaysLeft: number;
  effectiveDaysLeft: number;
  dailyRate: number;
  weeklyRate: number;
  monthlyRate: number;
  todayStatus: DayStatus;
  streak: number;
  rateDeltaVsBaseline: number;
  projectedCatchUpRate: number;
  projectedCatchUpDelta: number;
  extendedTargetDate: string;
}

export interface ReminderSettings {
  enabled: boolean;
  time: string; // HH:mm
}
