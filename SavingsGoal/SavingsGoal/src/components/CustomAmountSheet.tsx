import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import type { GoalMetrics, SavingsGoal } from '../types/savings';
import { formatINR, formatINRNumber, parseNumericInput } from '../utils/formatters';
import { ResponsiveSheet } from './ResponsiveSheet';

interface CustomAmountSheetProps {
  open: boolean;
  goal: SavingsGoal | null;
  metrics: GoalMetrics | null;
  onClose: () => void;
  onDeposit: (goalId: string, amount: number) => void;
}

const PRESET_AMOUNTS = [100, 250, 500, 1000, 2500, 5000];

export function CustomAmountSheet({
  open,
  goal,
  metrics,
  onClose,
  onDeposit,
}: CustomAmountSheetProps) {
  const [rawAmount, setRawAmount] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !metrics) return;
    setRawAmount(String(metrics.dailyRate || 500));
    setError(null);
  }, [open, metrics]);

  if (!goal || !metrics) return null;

  const amount = parseNumericInput(rawAmount);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) {
      setError('Enter an amount greater than ₹0.');
      return;
    }
    onDeposit(goal.id, amount);
  };

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Add Custom Saving"
      subtitle={`Adding to "${goal.name}" · ${formatINR(metrics.remainingAmount)} left`}
      footer={
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="custom-amount-form"
            className="flex min-h-[48px] flex-[2] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 active:scale-[0.99]"
          >
            <Plus className="h-4 w-4" />
            Save {amount > 0 ? formatINR(amount) : 'Amount'}
          </button>
        </div>
      }
    >
      <form id="custom-amount-form" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label
            htmlFor="custom-inr-amount"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Amount to Save Today (₹)
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center font-mono text-lg font-bold text-slate-500">
              ₹
            </span>
            <input
              id="custom-inr-amount"
              type="text"
              inputMode="numeric"
              autoFocus
              value={rawAmount ? formatINRNumber(amount) : ''}
              onChange={(e) => {
                setRawAmount(e.target.value.replace(/[^\d]/g, ''));
                if (error) setError(null);
              }}
              placeholder="500"
              className="min-h-[54px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 font-mono text-xl font-bold text-slate-900 tabular-nums focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>
        </div>

        <div>
          <span className="mb-2 block text-xs font-semibold text-slate-500">
            Quick Select
          </span>
          <div className="grid grid-cols-3 gap-2">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setRawAmount(String(preset));
                  if (error) setError(null);
                }}
                className={`min-h-[44px] rounded-xl border px-3 font-mono text-sm font-semibold tabular-nums transition-colors ${
                  amount === preset
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                +{formatINR(preset)}
              </button>
            ))}
          </div>
        </div>
      </form>
    </ResponsiveSheet>
  );
}
