import { ArrowRight, CalendarPlus, CheckCircle2, TrendingUp } from 'lucide-react';
import type { GoalMetrics, RecoveryMode, SavingsGoal } from '../types/savings';
import { formatDisplayDate, formatINR } from '../utils/formatters';
import { ResponsiveSheet } from './ResponsiveSheet';

interface SkipTodaySheetProps {
  open: boolean;
  goal: SavingsGoal | null;
  metrics: GoalMetrics | null;
  onClose: () => void;
  onSelectSkipMode: (goalId: string, mode: RecoveryMode) => void;
  onClearBacklog: (goalId: string) => void;
}

export function SkipTodaySheet({
  open,
  goal,
  metrics,
  onClose,
  onSelectSkipMode,
  onClearBacklog,
}: SkipTodaySheetProps) {
  if (!goal || !metrics) return null;

  const rateDiff = metrics.projectedCatchUpRate - metrics.dailyRate;
  const totalBacklogIfSkipped = goal.backlogAmount + metrics.dailyRate;

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Skip Today / Kal Save Karunga"
      subtitle={`Missing a day happens. Pick how "${goal.name}" should adjust.`}
    >
      <div className="space-y-3.5">
        {/* Option 1: Auto Catch-Up Mode */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <TrendingUp className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Auto Catch-Up Mode
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  Keep target date{' '}
                  <span className="font-semibold text-slate-800">
                    {formatDisplayDate(goal.targetDate)}
                  </span>{' '}
                  and spread today&apos;s {formatINR(metrics.dailyRate)} across remaining days.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
            <span className="text-slate-600">Daily rate change</span>
            <div className="flex items-center gap-2 font-mono font-semibold tabular-nums">
              <span className="text-slate-500">{formatINR(metrics.dailyRate)}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-amber-700">
                {formatINR(metrics.projectedCatchUpRate)}/day
              </span>
              {rateDiff > 0 && (
                <span className="text-xs text-amber-700">
                  (+{formatINR(rateDiff)}/day)
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectSkipMode(goal.id, 'catchup')}
            className="mt-3 flex min-h-[48px] w-full items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800 active:scale-[0.99]"
          >
            Skip Today &amp; Recalculate Rate
          </button>
        </div>

        {/* Option 2: +1 Day Extend Mode */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <CalendarPlus className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-slate-900">
                +1 Day Extend Mode
              </h3>
              <p className="mt-0.5 text-sm text-slate-600">
                Keep your daily saving at{' '}
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatINR(metrics.dailyRate)}/day
                </span>{' '}
                and move your target date forward by 1 day.
              </p>
            </div>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm">
            <span className="text-slate-600">Target purchase date</span>
            <div className="flex items-center gap-2 font-semibold">
              <span className="text-slate-500">{formatDisplayDate(goal.targetDate)}</span>
              <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="text-emerald-700">
                {formatDisplayDate(metrics.extendedTargetDate)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSelectSkipMode(goal.id, 'extend')}
            className="mt-3 flex min-h-[48px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50 active:scale-[0.99]"
          >
            Extend Target Date by 1 Day
          </button>
        </div>

        {/* 1-Click Catch Up Missed / Clear Backlog */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-bold text-slate-900">
                Ready to catch up right now?
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                {goal.backlogAmount > 0
                  ? `You have ${formatINR(goal.backlogAmount)} in missed backlog. Clear it in one tap to reset your pace.`
                  : `Deposit ${formatINR(totalBacklogIfSkipped)} now instead of skipping today.`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onClearBacklog(goal.id)}
            className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.99]"
          >
            <CheckCircle2 className="h-4 w-4" />
            {goal.backlogAmount > 0
              ? `Clear Backlog / Catch Up Missed (${formatINR(goal.backlogAmount)})`
              : `Catch Up Missed & Save Today (${formatINR(metrics.dailyRate)})`}
          </button>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
