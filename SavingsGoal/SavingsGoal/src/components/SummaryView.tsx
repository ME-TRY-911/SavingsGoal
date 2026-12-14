import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  Clock,
  Flame,
  PiggyBank,
  ReceiptText,
  Target,
  Trophy,
} from 'lucide-react';
import {
  GOAL_CATEGORIES,
  type GoalMetrics,
  type SavingsGoal,
  type TransactionType,
} from '../types/savings';
import {
  formatINR,
  formatTransactionTime,
  getGoalTransactions,
} from '../utils/formatters';

interface GoalWithMetrics {
  goal: SavingsGoal;
  metrics: GoalMetrics;
}

interface SummaryViewProps {
  items: GoalWithMetrics[];
  onSelectGoalForCustom: (goalId: string) => void;
}

function txTypeLabel(type: TransactionType): string {
  switch (type) {
    case 'daily':
      return 'Daily Save';
    case 'custom':
      return 'Custom Deposit';
    case 'catchup':
      return 'Catch-Up';
    case 'initial':
      return 'Initial Saved';
    case 'skip':
      return 'Skipped (Kal)';
  }
}

export function SummaryView({ items, onSelectGoalForCustom }: SummaryViewProps) {
  const [selectedGoalFilter, setSelectedGoalFilter] = useState<string>('all');

  const totalSaved = items.reduce((acc, x) => acc + x.goal.savedAmount, 0);
  const totalTarget = items.reduce((acc, x) => acc + x.goal.targetAmount, 0);
  const totalRemaining = Math.max(0, totalTarget - totalSaved);
  const overallProgress =
    totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 100)) : 0;

  const activeItems = items.filter((x) => !x.metrics.isCompleted);
  const completedItems = items.filter((x) => x.metrics.isCompleted);
  const totalDailyTarget = activeItems.reduce((acc, x) => acc + x.metrics.dailyRate, 0);
  const bestStreak = items.reduce((max, x) => Math.max(max, x.metrics.streak), 0);
  const totalSkipped = items.reduce((acc, x) => acc + x.goal.skippedCount, 0);
  const totalBacklog = items.reduce((acc, x) => acc + x.goal.backlogAmount, 0);

  const categoryTotals = GOAL_CATEGORIES.map((category) => {
    const matching = items.filter((x) => x.goal.category === category);
    const saved = matching.reduce((acc, x) => acc + x.goal.savedAmount, 0);
    const target = matching.reduce((acc, x) => acc + x.goal.targetAmount, 0);
    return { category, count: matching.length, saved, target };
  }).filter((row) => row.count > 0);

  const allPassbookEntries = useMemo(() => {
    const combined = items.flatMap(({ goal }) => {
      if (selectedGoalFilter !== 'all' && goal.id !== selectedGoalFilter) {
        return [];
      }
      return getGoalTransactions(goal).map((tx) => ({
        ...tx,
        goalName: goal.name,
        goalCategory: goal.category,
      }));
    });
    return combined.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  }, [items, selectedGoalFilter]);

  const depositCount = allPassbookEntries.filter(
    (entry) => entry.type !== 'skip' && entry.amount > 0
  ).length;

  return (
    <div className="space-y-5">
      {/* KPI Overview Grid */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Total Saved</span>
            <PiggyBank className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
            {formatINR(totalSaved)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {overallProgress}% of {formatINR(totalTarget)}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Daily Commitment</span>
            <Target className="h-4 w-4 text-slate-700" />
          </div>
          <div className="mt-2 font-mono text-xl font-bold text-emerald-700 tabular-nums sm:text-2xl">
            {formatINR(totalDailyTarget)}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatINR(totalDailyTarget * 7)}/wk · {formatINR(totalDailyTarget * 30)}/mo
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Best Streak</span>
            <Flame className="h-4 w-4 text-amber-600" />
          </div>
          <div className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
            {bestStreak} days
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {totalSkipped} skipped total
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Goals Status</span>
            <Trophy className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-mono text-xl font-bold text-slate-900 tabular-nums sm:text-2xl">
            {completedItems.length}/{items.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 tabular-nums">
            {formatINR(totalRemaining)} remaining
          </div>
        </div>
      </div>

      {/* Category Distribution & Quick Top-Up */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-base font-bold text-slate-900">
            Savings by Category
          </h3>
          {categoryTotals.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              Add a wishlist goal to see category allocation.
            </p>
          ) : (
            <div className="mt-4 space-y-3.5">
              {categoryTotals.map((row) => {
                const pct =
                  row.target > 0
                    ? Math.min(100, Math.round((row.saved / row.target) * 100))
                    : 0;
                return (
                  <div key={row.category}>
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-slate-800">
                        {row.category}{' '}
                        <span className="font-normal text-slate-400">
                          ({row.count})
                        </span>
                      </span>
                      <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                        {formatINR(row.saved)} / {formatINR(row.target)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">
              Active Goals Pace
            </h3>
            {totalBacklog > 0 && (
              <span className="font-mono text-xs font-semibold text-amber-700 tabular-nums">
                Backlog: {formatINR(totalBacklog)}
              </span>
            )}
          </div>
          {activeItems.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">
              No active goals right now. Create a new goal to start tracking daily savings.
            </p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100">
              {activeItems.map(({ goal, metrics }) => (
                <div
                  key={goal.id}
                  className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-0"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {goal.name}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      {formatINR(metrics.dailyRate)}/day · {metrics.progressPercent}% funded
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectGoalForCustom(goal.id)}
                    className="min-h-[40px] shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
                  >
                    + Deposit
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Full Deposit Record / Passbook */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 sm:text-lg">
              Deposit Record · Passbook
            </h3>
            <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
              When and how much you saved ({depositCount}{' '}
              {depositCount === 1 ? 'deposit' : 'deposits'})
            </p>
          </div>

          {items.length > 0 && (
            <select
              aria-label="Filter deposit record by goal"
              value={selectedGoalFilter}
              onChange={(e) => setSelectedGoalFilter(e.target.value)}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-base font-medium text-slate-800 focus:border-emerald-600 focus:outline-none sm:text-sm"
            >
              <option value="all">All Goals ({items.length})</option>
              {items.map(({ goal }) => (
                <option key={goal.id} value={goal.id}>
                  {goal.name}
                </option>
              ))}
            </select>
          )}
        </div>

        {allPassbookEntries.length === 0 ? (
          <div className="py-8 text-center">
            <ReceiptText className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No deposit records yet
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Your daily saves and custom INR deposits will appear here with date and time.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {allPassbookEntries.map((entry) => {
              const isSkip = entry.type === 'skip';
              return (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-3 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isSkip
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {isSkip ? (
                        <Clock className="h-4 w-4" />
                      ) : (
                        <ArrowDownLeft className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-1.5 text-sm font-semibold text-slate-900">
                        <span className="truncate">{entry.goalName}</span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs font-medium text-slate-600">
                          {txTypeLabel(entry.type)}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-xs text-slate-500 tabular-nums">
                        {formatTransactionTime(entry.timestamp, entry.dateKey)}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                      isSkip ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {isSkip ? 'Skipped' : `+${formatINR(entry.amount)}`}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
