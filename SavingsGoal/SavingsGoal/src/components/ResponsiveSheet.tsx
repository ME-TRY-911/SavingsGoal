import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ResponsiveSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidthClass?: string;
}

export function ResponsiveSheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  maxWidthClass = 'md:max-w-lg',
}: ResponsiveSheetProps) {
  useEffect(() => {
    if (!open) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sheet-dialog-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet on mobile (<768px), Centered Dialog on desktop (>=768px) */}
      <div
        className={`relative z-10 flex w-full flex-col bg-white shadow-2xl rounded-t-3xl md:rounded-2xl max-h-[92dvh] md:max-h-[88vh] animate-sheet-up safe-bottom ${maxWidthClass}`}
      >
        {/* Mobile Drag Handle Pill */}
        <div className="flex justify-center pt-3 pb-1 md:hidden" aria-hidden="true">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Sheet Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 pt-3 pb-4 md:px-6 md:pt-5">
          <div className="min-w-0">
            <h2
              id="sheet-dialog-title"
              className="font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl"
            >
              {title}
            </h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 md:px-6 md:py-5">
          {children}
        </div>

        {/* Optional Fixed Bottom Action Area */}
        {footer && (
          <div className="border-t border-slate-100 bg-white px-5 py-4 rounded-b-none md:rounded-b-2xl md:px-6">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
