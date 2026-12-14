import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Check } from 'lucide-react';
import { GOAL_CATEGORIES, type GoalCategory, type SavingsGoal } from '../types/savings';
import {
  addMonthsToToday,
  computeSavingsPreview,
  formatDisplayDate,
  formatINR,
  formatINRNumber,
  getLocalDateKey,
  parseNumericInput,
} from '../utils/formatters';
import { ResponsiveSheet } from './ResponsiveSheet';

interface GoalFormSheetProps {
  open: boolean;
  editingGoal: SavingsGoal | null;
  onClose: () => void;
  onSave: (payload: {
    name: string;
    targetAmount: number;
    savedAmount: number;
    category: GoalCategory;
    targetDate: string;
  }) => void;
}

const QUICK_HORIZONS = [
  { label: '+1 Month', months: 1 },
  { label: '+3 Months', months: 3 },
  { label: '+6 Months', months: 6 },
  { label: '+1 Year', months: 12 },
];

export function GoalFormSheet({
  open,
  editingGoal,
  onClose,
  onSave,
}: GoalFormSheetProps) {
  const [name, setName] = useState('');
  const [targetRaw, setTargetRaw] = useState('');
  const [savedRaw, setSavedRaw] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Gadgets');
  const [targetDate, setTargetDate] = useState(() => addMonthsToToday(3));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    if (editingGoal) {
      setName(editingGoal.name);
      setTargetRaw(String(editingGoal.targetAmount));
      setSavedRaw(String(editingGoal.savedAmount));
      setCategory(editingGoal.category);
      setTargetDate(editingGoal.targetDate);
    } else {
      setName('');
      setTargetRaw('50000');
      setSavedRaw('0');
      setCategory('Gadgets');
      setTargetDate(addMonthsToToday(3));
    }
    setError(null);
  }, [open, editingGoal]);

  const targetAmount = parseNumericInput(targetRaw);
  const savedAmount = parseNumericInput(savedRaw);
  const minDate = getLocalDateKey();

  const preview = useMemo(
    () => computeSavingsPreview(targetAmount, savedAmount, targetDate),
    [targetAmount, savedAmount, targetDate]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Enter an item name for your wishlist goal.');
      return;
    }
    if (targetAmount <= 0) {
      setError('Enter a target price greater than ₹0.');
      return;
    }
    if (!targetDate) {
      setError('Choose a target purchase date.');
      return;
    }
    onSave({
      name: trimmedName,
      targetAmount,
      savedAmount: Math.min(savedAmount, targetAmount),
      category,
      targetDate,
    });
  };

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title={editingGoal ? 'Edit Wishlist Goal' : 'Add Wishlist Goal'}
      subtitle="Set your INR target and see your daily savings plan live"
      footer={
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="goal-form-id"
            className="flex min-h-[48px] flex-[2] items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 active:scale-[0.99] whitespace-nowrap"
          >
            <Check className="h-4 w-4" />
            {editingGoal ? 'Save Changes' : 'Create Goal'}
          </button>
        </div>
      }
    >
      <form id="goal-form-id" onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Item Name */}
        <div>
          <label
            htmlFor="goal-name"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Item Name
          </label>
          <input
            id="goal-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g., iPhone 16, Royal Enfield, MacBook"
            maxLength={60}
            className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
          />
        </div>

        {/* Target & Initial Saved in INR */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="goal-target"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Total Target Price (₹)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-base font-semibold text-slate-500">
                ₹
              </span>
              <input
                id="goal-target"
                type="text"
                inputMode="numeric"
                value={targetRaw ? formatINRNumber(targetAmount) : ''}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '');
                  setTargetRaw(digits);
                  if (error) setError(null);
                }}
                placeholder="1,00,000"
                className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3.5 font-mono text-base font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="goal-saved"
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Already Saved (₹)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center font-mono text-base font-semibold text-slate-500">
                ₹
              </span>
              <input
                id="goal-saved"
                type="text"
                inputMode="numeric"
                value={savedRaw ? formatINRNumber(savedAmount) : ''}
                onChange={(e) => {
                  const digits = e.target.value.replace(/[^\d]/g, '');
                  setSavedRaw(digits);
                }}
                placeholder="0"
                className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3.5 font-mono text-base font-semibold text-slate-900 tabular-nums placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
            </div>
          </div>
        </div>

        {/* Category Selector */}
        <div>
          <span className="mb-1.5 block text-sm font-semibold text-slate-800">
            Category
          </span>
          <div className="grid grid-cols-3 gap-2">
            {GOAL_CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[44px] rounded-xl border px-3 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Purchase Date + Quick Chips */}
        <div>
          <label
            htmlFor="goal-date"
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Target Purchase Date
          </label>
          <div className="relative">
            <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="goal-date"
              type="date"
              min={minDate}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-3.5 text-base font-medium text-slate-900 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
            />
          </div>

          <div className="mt-2.5 grid grid-cols-4 gap-2">
            {QUICK_HORIZONS.map((chip) => {
              const chipDate = addMonthsToToday(chip.months);
              const isSelected = targetDate === chipDate;
              return (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => setTargetDate(chipDate)}
                  className={`min-h-[40px] rounded-lg border px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isSelected
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Real-Time Live Savings Breakdown Preview */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-emerald-800">
              Live Savings Plan
            </span>
            <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
              {preview.daysLeft} {preview.daysLeft === 1 ? 'day' : 'days'} left
            </span>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2 border-b border-emerald-200/70 pb-3">
            <div>
              <div className="text-xs text-slate-600">Daily</div>
              <div className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums sm:text-lg">
                {formatINR(preview.dailyRate)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-600">Weekly</div>
              <div className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums sm:text-lg">
                {formatINR(preview.weeklyRate)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-600">Monthly</div>
              <div className="mt-0.5 font-mono text-base font-bold text-slate-900 tabular-nums sm:text-lg">
                {formatINR(preview.monthlyRate)}
              </div>
            </div>
          </div>

          <p className="mt-3 text-sm font-medium leading-snug text-slate-800">
            {targetAmount <= 0 ? (
              'Enter a target price to calculate your daily savings rate.'
            ) : preview.isFunded ? (
              `Your ${name.trim() || 'item'} is already 100% funded.`
            ) : (
              <>
                Save{' '}
                <span className="font-mono font-bold text-emerald-700 tabular-nums">
                  {formatINR(preview.dailyRate)}/day
                </span>{' '}
                to buy your{' '}
                <span className="font-semibold text-slate-900">
                  {name.trim() || 'item'}
                </span>{' '}
                by{' '}
                <span className="font-semibold text-slate-900">
                  {formatDisplayDate(targetDate)}
                </span>
              </>
            )}
          </p>
        </div>
      </form>
    </ResponsiveSheet>
  );
}
