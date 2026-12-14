import {
  CheckCircle2,
  Pencil,
  ReceiptText,
  Trash2,
} from 'lucide-react';
import type { GoalMetrics, SavingsGoal } from '../types/savings';
import { formatDisplayDate, formatINR } from '../utils/formatters';

interface GoalCardProps {
  goal: SavingsGoal;
  metrics: GoalMetrics;
  isSelected: boolean;
  onSelect: (goalId: string) => void;
  onEdit: (goal: SavingsGoal) => void;
  onDelete: (goal: SavingsGoal) => void;
  onOpenHistory: (goalId: string) => void;
}

export function GoalCard({
  goal,
  metrics,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
  onOpenHistory,
}: GoalCardProps) {
  const statusTag = metrics.isCompleted
    ? 'Achieved'
    : goal.backlogAmount > 0
    ? 'Catch-Up'
    : metrics.todayStatus === 'saved'
    ? 'Saved Today'
    : `${formatINR(metrics.dailyRate)}/day`;

  return (
    <article
      onClick={() => onSelect(goal.id)}
      className={`cursor-pointer rounded-2xl border bg-white p-4 transition-all ${
        isSelected
          ? 'border-emerald-500/60 ring-2 ring-emerald-500/25 shadow-[0_8px_24px_-6px_rgba(16,185,129,0.16)]'
          : 'border-slate-200/80 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.06)] hover:border-emerald-300'
      }`}
    >
      {/* Top Row: Category + Status Tag on left, subtle quick actions on right */}
      <div className="flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${
            metrics.isCompleted
              ? 'bg-emerald-50 text-emerald-700'
              : goal.backlogAmount > 0
              ? 'bg-amber-50 text-amber-800'
              : 'bg-emerald-50/90 text-emerald-700'
          }`}
        >
          <span>{goal.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{statusTag}</span>
        </span>

        <div
          className="flex shrink-0 items-center -mr-1.5 -mt-1"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onOpenHistory(goal.id)}
            aria-label={`View deposit record for ${goal.name}`}
            title="Deposit Record"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <ReceiptText className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit(goal)}
            aria-label={`Edit ${goal.name}`}
            title="Edit Goal"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <Pencil className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(goal)}
            aria-label={`Delete ${goal.name}`}
            title="Delete Goal"
            className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Title */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect(goal.id);
        }}
        className="mt-1.5 block w-full text-left focus:outline-none"
      >
        <h3 className="font-display text-lg font-bold tracking-tight text-slate-900 truncate">
          {goal.name}
        </h3>
      </button>

      {/* Target Date + Percentage */}
      <div className="mt-1 flex items-center justify-between gap-2 text-xs">
        <span className="text-slate-500 tabular-nums">
          Target: {formatDisplayDate(goal.targetDate)}
        </span>
        <span className="font-mono text-sm font-bold text-emerald-600 tabular-nums">
          {metrics.progressPercent}%
        </span>
      </div>

      {/* Progress Bar */}
      <div
        className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100"
        role="progressbar"
        aria-valuenow={metrics.progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${goal.name} savings progress`}
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 transition-all duration-300"
          style={{ width: `${metrics.progressPercent}%` }}
        />
      </div>

      {/* Bottom Row: Saved / Target + Days Left */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="min-w-0 truncate tabular-nums">
          <span className="font-mono text-sm font-bold text-slate-900">
            {formatINR(goal.savedAmount)}
          </span>
          <span className="font-mono text-xs font-medium text-slate-400">
            {' '}/ {formatINR(goal.targetAmount)}
          </span>
        </div>

        {metrics.isCompleted ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>100% Funded</span>
          </span>
        ) : (
          <span className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums whitespace-nowrap">
            {metrics.calendarDaysLeft} days left
          </span>
        )}
      </div>
    </article>
  );
}
