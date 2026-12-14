import {
  Check,
  CheckCircle2,
  Coins,
  Plus,
  ReceiptText,
  RotateCcw,
  SkipForward,
  Trophy,
} from 'lucide-react';
import type { DayStatus, GoalMetrics, SavingsGoal } from '../types/savings';
import {
  formatDisplayDate,
  formatINR,
  formatShortDayLabel,
  getLast7DateKeys,
} from '../utils/formatters';

interface GoalFocusPanelProps {
  goal: SavingsGoal;
  metrics: GoalMetrics;
  onSaveToday: (goalId: string) => void;
  onOpenCustom: (goalId: string) => void;
  onOpenSkip: (goalId: string) => void;
  onClearBacklog: (goalId: string) => void;
  onOpenHistory: (goalId: string) => void;
  onEdit: (goal: SavingsGoal) => void;
  onCelebrate?: () => void;
}

export function GoalFocusPanel({
  goal,
  metrics,
  onSaveToday,
  onOpenCustom,
  onOpenSkip,
  onClearBacklog,
  onOpenHistory,
  onEdit,
  onCelebrate,
}: GoalFocusPanelProps) {
  const last7Keys = getLast7DateKeys();

  const statusLabel = (status: DayStatus): string => {
    if (status === 'saved') return 'Saved';
    if (status === 'skipped') return 'Skipped';
    return 'Pending';
  };

  return (
    <section
      aria-label={`Quick save controls for ${goal.name}`}
      className="rounded-3xl border border-emerald-950/5 bg-white p-5 shadow-[0_10px_32px_-8px_rgba(16,185,129,0.14)]"
    >
      {/* Header Row: 7-Day Saving Streak + Streak Pill */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="font-display text-base font-bold tracking-tight text-slate-900">
            7-Day Saving Streak
          </h2>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
            <span className="truncate font-medium text-slate-700">{goal.name}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onOpenHistory(goal.id)}
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline whitespace-nowrap shrink-0"
            >
              <ReceiptText className="h-3 w-3" />
              <span>Record</span>
            </button>
          </div>
        </div>

        <div className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 tabular-nums whitespace-nowrap">
          <span aria-hidden="true">🔥</span>
          <span>{metrics.streak} day streak</span>
        </div>
      </div>

      {/* Connected 7-Day Horizontal Timeline */}
      <div className="relative mt-5" aria-label="7-day savings streak timeline">
        <div className="grid grid-cols-7 items-start">
          {last7Keys.map((dateKey, idx) => {
            const entry = goal.history[dateKey];
            const status: DayStatus = entry ? entry.status : 'pending';
            const { shortWeekday, isToday } = formatShortDayLabel(dateKey);

            const prevKey = idx > 0 ? last7Keys[idx - 1] : null;
            const prevStatus: DayStatus = prevKey
              ? goal.history[prevKey]?.status ?? 'pending'
              : 'pending';
            const leftLineActive =
              idx > 0 &&
              (prevStatus === 'saved' || status === 'saved' || isToday);

            const nextKey = idx < last7Keys.length - 1 ? last7Keys[idx + 1] : null;
            const nextStatus: DayStatus = nextKey
              ? goal.history[nextKey]?.status ?? 'pending'
              : 'pending';
            const rightLineActive =
              idx < last7Keys.length - 1 &&
              (status === 'saved' && (nextStatus === 'saved' || nextKey === last7Keys[last7Keys.length - 1]));

            return (
              <div
                key={dateKey}
                title={`${formatDisplayDate(dateKey)}: ${statusLabel(status)}`}
                className="relative flex flex-col items-center"
              >
                {/* Left connector segment */}
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-4 right-1/2 h-[2px] w-1/2 ${
                      leftLineActive ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                )}
                {/* Right connector segment */}
                {idx < last7Keys.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`absolute top-4 left-1/2 h-[2px] w-1/2 ${
                      rightLineActive ? 'bg-emerald-500' : 'bg-slate-200'
                    }`}
                  />
                )}

                {/* Day Circle */}
                <span
                  aria-label={`${formatDisplayDate(dateKey)}: ${statusLabel(status)}`}
                  className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-transform ${
                    status === 'saved'
                      ? 'bg-emerald-500 text-white shadow-xs'
                      : status === 'skipped'
                      ? 'bg-amber-500 text-white shadow-xs'
                      : isToday
                      ? 'border-2 border-emerald-500 bg-white ring-4 ring-emerald-100'
                      : 'border border-slate-200 bg-white text-slate-400'
                  }`}
                >
                  {status === 'saved' ? (
                    <Check className="h-4 w-4 stroke-[2.75]" />
                  ) : status === 'skipped' ? (
                    'K'
                  ) : isToday ? (
                    <span className="h-3.5 w-3.5 rounded-full bg-emerald-500" />
                  ) : null}
                </span>

                {/* Day Label */}
                <span
                  className={`mt-2 text-[11px] leading-none ${
                    isToday
                      ? 'font-bold text-slate-900'
                      : 'font-medium text-slate-500'
                  }`}
                >
                  {shortWeekday}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Backlog Catch-Up Notice if missed days accumulated */}
      {!metrics.isCompleted && goal.backlogAmount > 0 && (
        <div className="mt-4 flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/80 px-3.5 py-2.5">
          <div className="min-w-0 text-xs text-amber-900">
            <span className="font-semibold">Missed backlog:</span>{' '}
            <span className="font-mono font-bold tabular-nums">
              {formatINR(goal.backlogAmount)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onClearBacklog(goal.id)}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-xl bg-amber-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-amber-700 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Catch Up</span>
          </button>
        </div>
      )}

      {/* Action Buttons */}
      {!metrics.isCompleted ? (
        <div className="mt-5 space-y-2.5">
          {metrics.todayStatus === 'saved' ? (
            <div className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-bold text-emerald-800">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span>Today&apos;s Saving Logged ({formatINR(metrics.dailyRate)})</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onSaveToday(goal.id)}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 px-5 font-display text-base font-bold text-white shadow-md shadow-emerald-600/20 transition-all hover:from-emerald-600 hover:to-teal-700 active:scale-[0.99] whitespace-nowrap"
            >
              <Coins className="h-5 w-5 text-amber-200" />
              <span>Save {formatINR(metrics.dailyRate)} Today</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => onOpenSkip(goal.id)}
              className={`flex min-h-[52px] flex-col items-center justify-center rounded-2xl border px-3 py-1.5 transition-colors ${
                metrics.todayStatus === 'skipped'
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-amber-200 hover:bg-amber-50/70'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap">
                <SkipForward className="h-4 w-4 text-slate-600" />
                <span>
                  {metrics.todayStatus === 'skipped' ? 'Skipped · Options' : 'Skip / Kal'}
                </span>
              </span>
              <span className="mt-0.5 text-[11px] font-medium text-slate-500 whitespace-nowrap">
                {goal.skippedCount > 0
                  ? `${goal.skippedCount} skipped · +1 Day Target`
                  : '+1 Day Target'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenCustom(goal.id)}
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50/70 px-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 whitespace-nowrap"
            >
              <Plus className="h-4 w-4 text-slate-700" />
              <span>Custom Amount</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <Trophy className="h-5 w-5 shrink-0 text-emerald-600" />
              <span>Goal Achieved · 100% Funded</span>
            </div>
            {onCelebrate && (
              <button
                type="button"
                onClick={onCelebrate}
                className="text-xs font-semibold text-emerald-700 hover:underline whitespace-nowrap"
              >
                Celebrate
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => onEdit(goal)}
            className="flex min-h-[48px] w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100"
          >
            Update or Reuse Goal
          </button>
        </div>
      )}
    </section>
  );
}
