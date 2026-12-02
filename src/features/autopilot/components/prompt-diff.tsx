import { useMemo } from 'react';
import { cn } from '@/lib/cn';
import { diffWords } from '../lib/diff';

/** Before/after instructions as one inline, word-level diff. */
export function PromptDiff({
  before,
  after,
  className,
}: {
  before: string;
  after: string;
  className?: string;
}) {
  const parts = useMemo(() => diffWords(before, after), [before, after]);
  return (
    <p
      className={cn(
        'whitespace-pre-wrap rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm leading-relaxed text-zinc-700 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300',
        className,
      )}
    >
      {parts.map((part, i) =>
        part.type === 'same' ? (
          <span key={i}>{part.text}</span>
        ) : part.type === 'added' ? (
          <ins
            key={i}
            className="rounded bg-emerald-100 px-0.5 text-emerald-900 no-underline dark:bg-emerald-500/20 dark:text-emerald-200"
          >
            {part.text}
          </ins>
        ) : (
          <del
            key={i}
            className="rounded bg-rose-100 px-0.5 text-rose-900 dark:bg-rose-500/20 dark:text-rose-300"
          >
            {part.text}
          </del>
        ),
      )}
    </p>
  );
}
