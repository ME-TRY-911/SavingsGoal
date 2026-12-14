import { Trash2 } from 'lucide-react';
import type { SavingsGoal } from '../types/savings';
import { formatINR } from '../utils/formatters';
import { ResponsiveSheet } from './ResponsiveSheet';

interface DeleteConfirmSheetProps {
  open: boolean;
  goal: SavingsGoal | null;
  onClose: () => void;
  onConfirmDelete: (goalId: string) => void;
}

export function DeleteConfirmSheet({
  open,
  goal,
  onClose,
  onConfirmDelete,
}: DeleteConfirmSheetProps) {
  if (!goal) return null;

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Delete Wishlist Goal?"
      subtitle="This will remove the goal and its 7-day savings history."
      maxWidthClass="md:max-w-md"
      footer={
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Keep Goal
          </button>
          <button
            type="button"
            onClick={() => onConfirmDelete(goal.id)}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      }
    >
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="font-display text-base font-bold text-slate-900">
          {goal.name}
        </div>
        <div className="mt-1 flex items-center gap-2 text-sm text-slate-600">
          <span>{goal.category}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {formatINR(goal.savedAmount)} of {formatINR(goal.targetAmount)} saved
          </span>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
