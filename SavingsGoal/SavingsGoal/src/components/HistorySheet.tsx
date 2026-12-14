import { ArrowDownLeft, Clock, ReceiptText } from 'lucide-react';
import type { SavingsGoal, TransactionType } from '../types/savings';
import {
  formatINR,
  formatTransactionTime,
  getGoalTransactions,
} from '../utils/formatters';
import { ResponsiveSheet } from './ResponsiveSheet';

interface HistorySheetProps {
  open: boolean;
  goal: SavingsGoal | null;
  onClose: () => void;
}

function getTransactionLabel(type: TransactionType): string {
  switch (type) {
    case 'daily':
      return 'Daily Save';
    case 'custom':
      return 'Custom Deposit';
    case 'catchup':
      return 'Backlog Catch-Up';
    case 'initial':
      return 'Initial / Earlier Saved';
    case 'skip':
      return 'Skipped (Kal)';
  }
}

export function HistorySheet({ open, goal, onClose }: HistorySheetProps) {
  if (!goal) return null;

  const entries = getGoalTransactions(goal);
  const depositEntries = entries.filter((e) => e.type !== 'skip' && e.amount > 0);

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Deposit Record · Passbook"
      subtitle={`${goal.name} · ${formatINR(goal.savedAmount)} of ${formatINR(goal.targetAmount)} saved`}
      footer={
        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
        >
          Close
        </button>
      }
    >
      <div className="space-y-4">
        {/* Compact Totals Strip */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
          <div>
            <div className="text-xs font-medium text-slate-500">Total Deposited</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-emerald-700 tabular-nums">
              {formatINR(goal.savedAmount)}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Entries Logged</div>
            <div className="mt-0.5 font-mono text-lg font-bold text-slate-900 tabular-nums">
              {depositEntries.length}{' '}
              <span className="text-xs font-medium text-slate-500">
                {depositEntries.length === 1 ? 'deposit' : 'deposits'}
              </span>
            </div>
          </div>
        </div>

        {/* Chronological List */}
        {entries.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center">
            <ReceiptText className="mx-auto h-7 w-7 text-slate-400" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              No deposits logged yet
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Tap &ldquo;Save Today&apos;s ₹...&rdquo; or &ldquo;+ Custom ₹&rdquo; to record your first deposit.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white px-4">
            {entries.map((item) => {
              const isSkip = item.type === 'skip';
              return (
                <div
                  key={item.id}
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
                      <div className="truncate text-sm font-semibold text-slate-900">
                        {getTransactionLabel(item.type)}
                      </div>
                      <div className="truncate text-xs text-slate-500 tabular-nums">
                        {formatTransactionTime(item.timestamp, item.dateKey)}
                        {item.note ? ` · ${item.note}` : ''}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`shrink-0 font-mono text-sm font-bold tabular-nums ${
                      isSkip ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {isSkip ? 'Skipped' : `+${formatINR(item.amount)}`}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </ResponsiveSheet>
  );
}
