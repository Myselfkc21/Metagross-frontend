import { cn } from '@/lib/cn';

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={cn('h-7 w-7', className)}
      aria-hidden
    >
      <rect width="32" height="32" rx="8" className="fill-brand-700" />
      <path
        d="M10 10.5 16 21.5M22 10.5 16 21.5M10 10.5h12"
        stroke="#a5f3fc"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="10" cy="10.5" r="3.25" fill="#ecfeff" />
      <circle cx="22" cy="10.5" r="3.25" fill="#ecfeff" />
      <circle cx="16" cy="21.5" r="3.25" fill="#22d3ee" />
    </svg>
  );
}
