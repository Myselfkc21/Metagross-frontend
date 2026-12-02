import {
  Activity,
  BarChart3,
  BookOpen,
  LayoutDashboard,
  Monitor,
  Moon,
  Sun,
  Wand2,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { API_URL } from '@/config';
import { DemoBanner } from '@/features/auth/demo-banner';
import { UserMenu } from '@/features/auth/user-menu';
import { cn } from '@/lib/cn';
import { useTheme, type Theme } from '@/lib/theme';
import { LogoMark } from './logo';

const NAV: Array<{
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
}> = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/workflows', label: 'Workflows', icon: Workflow },
  { to: '/executions', label: 'Executions', icon: Activity },
  { to: '/autopilot', label: 'Autopilot', icon: Wand2 },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
];

const THEMES: Array<{ value: Theme; icon: LucideIcon; label: string }> = [
  { value: 'light', icon: Sun, label: 'Light' },
  { value: 'dark', icon: Moon, label: 'Dark' },
  { value: 'system', icon: Monitor, label: 'System' },
];

function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  return (
    <div
      className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800/80"
      role="radiogroup"
      aria-label="Theme"
    >
      {THEMES.map(({ value, icon: Icon, label }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={theme === value}
          title={label}
          onClick={() => setTheme(value)}
          className={cn(
            'flex flex-1 items-center justify-center rounded-md py-1.5 text-zinc-500 transition-colors',
            theme === value
              ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100'
              : 'hover:text-zinc-800 dark:hover:text-zinc-200',
          )}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}

function NavItem({ to, label, icon: Icon, end }: (typeof NAV)[number]) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors',
          isActive
            ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50'
            : 'text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-100',
        )
      }
    >
      <Icon className="h-4 w-4" />
      <span className="hidden md:inline">{label}</span>
    </NavLink>
  );
}

/** Sidebar on desktop, compact top bar on small screens. */
export function AppShell() {
  return (
    <div className="flex min-h-screen flex-col bg-zinc-50 text-zinc-900 md:flex-row dark:bg-zinc-950 dark:text-zinc-100">
      <aside className="sticky top-0 z-30 flex shrink-0 items-center gap-2 border-b border-zinc-200 bg-white px-3 py-2 md:h-screen md:w-60 md:flex-col md:items-stretch md:gap-0 md:border-b-0 md:border-r md:px-3 md:py-4 dark:border-zinc-800 dark:bg-zinc-900">
        <NavLink to="/" className="flex items-center gap-2.5 px-1.5 md:mb-6">
          <LogoMark />
          <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">
            Metagross
          </span>
        </NavLink>
        <nav className="flex flex-1 gap-1 md:flex-col">
          {NAV.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>
        <div className="flex items-center gap-2 md:flex-col md:items-stretch md:gap-3">
          <a
            href={`${API_URL}/api`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/50 dark:hover:text-zinc-100"
          >
            <BookOpen className="h-4 w-4" />
            <span className="hidden md:inline">API docs</span>
          </a>
          <div className="hidden w-24 sm:block md:w-auto">
            <ThemeSwitcher />
          </div>
          <div className="border-zinc-200 md:border-t md:pt-3 dark:border-zinc-800">
            <UserMenu />
          </div>
        </div>
      </aside>
      {/* On desktop the main area is exactly one screen tall and scrolls on
          its own, so full-height pages (canvases) fit beside the banner. */}
      <main className="flex min-w-0 flex-1 flex-col md:h-screen md:overflow-y-auto">
        <DemoBanner />
        <Outlet />
      </main>
    </div>
  );
}

/** Standard padded, width-limited content area for list pages. */
export function PageContainer({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-8">{children}</div>
  );
}
