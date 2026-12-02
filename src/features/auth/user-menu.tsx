import { LogOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { User } from '@/api/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { useAuth } from './use-auth';

export function Avatar({
  user,
  className,
}: {
  user: User;
  className?: string;
}) {
  const initials = user.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  return user.avatarUrl ? (
    <img
      src={user.avatarUrl}
      alt=""
      referrerPolicy="no-referrer"
      className={cn('h-7 w-7 rounded-full object-cover', className)}
    />
  ) : (
    <span
      className={cn(
        'flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-[11px] font-semibold text-white',
        className,
      )}
      aria-hidden
    >
      {initials}
    </span>
  );
}

/** Account button in the sidebar: who's signed in, remaining quota, sign out. */
export function UserMenu() {
  const { user, quota, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) =>
      event.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;
  const left = quota ? Math.max(0, quota.limit - quota.used) : null;

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
      >
        <Avatar user={user} />
        <span className="hidden min-w-0 flex-1 md:block">
          <span className="block truncate text-sm font-medium">
            {user.name}
          </span>
          <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
            {left === null ? user.email : `${left} runs left today`}
          </span>
        </span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute bottom-full right-0 z-40 mb-2 w-64 animate-fade-in rounded-xl border border-zinc-200 bg-white p-1.5 shadow-xl md:left-0 md:right-auto dark:border-zinc-800 dark:bg-zinc-900"
        >
          <div className="px-2.5 py-2">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-medium">{user.name}</p>
              {user.isDemo ? <Badge tone="warning">Demo</Badge> : null}
            </div>
            <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
              {user.email}
            </p>
          </div>
          {quota ? (
            <div className="mx-2.5 mb-2 rounded-lg bg-zinc-50 p-2.5 dark:bg-zinc-800/60">
              <div className="flex justify-between text-xs">
                <span className="text-zinc-500 dark:text-zinc-400">
                  Runs today
                </span>
                <span className="font-medium tabular-nums">
                  {quota.used} / {quota.limit}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                <div
                  className={cn(
                    'h-full rounded-full',
                    quota.used >= quota.limit ? 'bg-rose-500' : 'bg-brand-500',
                  )}
                  style={{
                    width: `${Math.min(100, (quota.used / quota.limit) * 100)}%`,
                  }}
                />
              </div>
            </div>
          ) : null}
          <button
            type="button"
            role="menuitem"
            onClick={signOut}
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}
