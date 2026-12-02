import { ChevronRight } from 'lucide-react';
import type { Step } from '@/api/types';
import { Markdown } from '@/components/ui/markdown';
import { cn } from '@/lib/cn';
import { compactNumber, duration, elapsed, usd } from '@/lib/format';
import { STEP_STATUS } from '../status';
import { StatusIcon } from '../status-badge';

const TONE_TEXT = {
  neutral: 'text-zinc-400',
  info: 'text-sky-500',
  success: 'text-emerald-500',
  warning: 'text-amber-500',
  danger: 'text-rose-500',
  muted: 'text-zinc-400',
} as const;

function StepOutput({ step }: { step: Step }) {
  if (step.status === 'queued') {
    return (
      <p className="text-xs text-zinc-500">
        Waiting for earlier steps to finish.
      </p>
    );
  }
  if (step.status === 'skipped') {
    return (
      <p className="text-xs text-zinc-500">
        Didn’t run because the execution ended first.
      </p>
    );
  }
  if (step.status === 'running') {
    return (
      <p className="text-xs text-sky-600 dark:text-sky-400">Working on it…</p>
    );
  }
  if (step.status === 'failed' || step.status === 'rejected') {
    return (
      <p className="whitespace-pre-wrap rounded-lg bg-rose-50 p-3 font-mono text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
        {step.output || 'No details were recorded.'}
      </p>
    );
  }
  return step.output ? (
    <Markdown>{step.output}</Markdown>
  ) : (
    <p className="text-xs text-zinc-500">No output.</p>
  );
}

/** Timeline of steps; the selected one is expanded to show its output. */
export function StepList({
  steps,
  labels,
  selectedId,
  onSelect,
  now,
}: {
  steps: Step[];
  labels: Map<string, string>;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  now: number;
}) {
  return (
    <ol className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {steps.map((step) => {
        const meta = STEP_STATUS[step.status] ?? STEP_STATUS.queued;
        const open = step.agent_id === selectedId;
        const time = elapsed(step.start_time, step.end_time, now);
        return (
          <li key={step.id}>
            <button
              type="button"
              onClick={() => onSelect(open ? null : step.agent_id)}
              aria-expanded={open}
              className={cn(
                'flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-800/40',
                open && 'bg-zinc-50 dark:bg-zinc-800/40',
              )}
            >
              <StatusIcon
                meta={meta}
                className={cn('h-4 w-4', TONE_TEXT[meta.tone])}
              />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {labels.get(step.agent_id) ?? step.agent_id}
                </span>
                <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {meta.label}
                  {step.model ? ` · ${step.model}` : ''}
                  {step.prompt_tokens + step.completion_tokens > 0
                    ? ` · ${usd(step.cost_usd)} · ${compactNumber(step.prompt_tokens + step.completion_tokens)} tokens`
                    : ''}
                </span>
              </span>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                {time == null ? '' : duration(time, { coarse: true })}
              </span>
              <ChevronRight
                className={cn(
                  'h-4 w-4 text-zinc-400 transition-transform',
                  open && 'rotate-90',
                )}
              />
            </button>
            {open ? (
              <div className="animate-fade-in px-4 pb-4 pt-1">
                <StepOutput step={step} />
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
