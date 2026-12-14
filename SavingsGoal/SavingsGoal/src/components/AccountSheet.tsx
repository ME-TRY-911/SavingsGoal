import type { User } from 'firebase/auth';
import { CheckCircle2, LogOut, ShieldCheck } from 'lucide-react';
import { ResponsiveSheet } from './ResponsiveSheet';

interface AccountSheetProps {
  open: boolean;
  user: User | null;
  cloudSyncEnabled: boolean;
  goalsCount: number;
  onClose: () => void;
  onRetrySync?: () => void;
  onSignOut: () => void;
}

export function AccountSheet({
  open,
  user,
  cloudSyncEnabled,
  goalsCount,
  onClose,
  onSignOut,
}: AccountSheetProps) {
  if (!user) return null;

  const initials =
    user.displayName
      ?.split(' ')
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() ||
    user.email?.[0]?.toUpperCase() ||
    'U';

  return (
    <ResponsiveSheet
      open={open}
      onClose={onClose}
      title="Your SaveBit Account"
      subtitle="Personal wishlist goals & daily savings"
      maxWidthClass="md:max-w-md"
      footer={
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Done
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          {user.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Google account avatar'}
              referrerPolicy="no-referrer"
              className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white"
            />
          ) : (
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-600 font-display text-base font-bold text-white">
              {initials}
            </div>
          )}
          <div className="min-w-0">
            <div className="truncate font-display text-base font-bold text-slate-900">
              {user.displayName || 'Google User'}
            </div>
            <div className="truncate text-sm text-slate-600">{user.email}</div>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div className="min-w-0 flex-1 text-sm">
              <div className="font-semibold text-slate-900">
                {cloudSyncEnabled ? 'Cloud Sync Active' : 'Account Active'}
              </div>
              <p className="mt-0.5 text-slate-600">
                {goalsCount} {goalsCount === 1 ? 'wishlist goal' : 'wishlist goals'} saved privately under this Google account.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck className="h-4 w-4 text-slate-400" />
          <span>Data is isolated per Google user account.</span>
        </div>
      </div>
    </ResponsiveSheet>
  );
}
