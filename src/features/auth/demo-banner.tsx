import { Info } from 'lucide-react';
import { useAuth } from './use-auth';

/** Reminds visitors that the demo account is shared and rate-limited. */
export function DemoBanner() {
  const { user, signOut } = useAuth();
  if (!user?.isDemo) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900 sm:px-8 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
      <Info className="h-3.5 w-3.5 shrink-0" />
      <span className="flex-1">
        You’re exploring the shared demo account. Anything you create is visible
        to other visitors, and runs are limited per day.
      </span>
      <button
        type="button"
        onClick={signOut}
        className="font-medium underline underline-offset-2 hover:no-underline"
      >
        Sign in for a private workspace
      </button>
    </div>
  );
}
