import { Handle, Position, type NodeProps } from '@xyflow/react';
import { Bot, Hand, Wrench } from 'lucide-react';
import { STEP_STATUS } from '@/features/executions/status';
import { StatusIcon } from '@/features/executions/status-badge';
import { cn } from '@/lib/cn';
import { NODE_WIDTH, type StepNode } from '../lib/graph';

const STATUS_RING: Record<string, string> = {
  running: 'ring-2 ring-sky-400/70 shadow-sky-500/20 shadow-lg',
  awaiting_approval: 'ring-2 ring-amber-400/80 shadow-amber-500/20 shadow-lg',
  completed: 'ring-1 ring-emerald-500/50',
  failed: 'ring-2 ring-rose-500/70',
  rejected: 'ring-2 ring-rose-500/70',
  skipped: 'opacity-55',
};

export function StepNodeView({ data, selected }: NodeProps<StepNode>) {
  const approval = data.kind === 'approval';
  const Icon = approval ? Hand : Bot;
  const status = data.status ? STEP_STATUS[data.status] : null;
  const subtitle = approval ? 'Human approval' : data.model || 'Default model';

  return (
    <div
      style={{ width: NODE_WIDTH }}
      className={cn(
        'group rounded-xl border bg-white text-left shadow-sm transition-shadow dark:bg-zinc-900',
        approval
          ? 'border-amber-300 dark:border-amber-500/40'
          : 'border-zinc-200 dark:border-zinc-700',
        data.status && STATUS_RING[data.status],
        selected &&
          'ring-2 ring-brand-500 ring-offset-2 ring-offset-zinc-50 dark:ring-offset-zinc-950',
      )}
    >
      <Handle type="target" position={Position.Left} className="step-handle" />
      <div className="flex items-start gap-3 p-3">
        <div
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-lg',
            approval
              ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
              : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
          )}
        >
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {data.label}
          </p>
          <p className="flex items-center gap-1.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
            {subtitle}
            {data.tools.length ? (
              <span className="inline-flex items-center gap-0.5">
                · <Wrench className="h-3 w-3" /> {data.tools.length}
              </span>
            ) : null}
          </p>
        </div>
      </div>
      {status ? (
        <div
          className={cn(
            'flex items-center gap-1.5 border-t border-zinc-100 px-3 py-1.5 text-xs font-medium dark:border-zinc-800',
            {
              neutral: 'text-zinc-500',
              info: 'text-sky-600 dark:text-sky-400',
              success: 'text-emerald-600 dark:text-emerald-400',
              warning: 'text-amber-600 dark:text-amber-400',
              danger: 'text-rose-600 dark:text-rose-400',
              muted: 'text-zinc-400',
            }[status.tone],
          )}
        >
          <StatusIcon meta={status} />
          {status.label}
        </div>
      ) : !approval ? (
        <div className="border-t border-zinc-100 px-3 py-2 dark:border-zinc-800">
          <p
            className={cn(
              'line-clamp-2 text-xs leading-relaxed',
              data.prompt
                ? 'text-zinc-600 dark:text-zinc-400'
                : 'italic text-rose-500 dark:text-rose-400',
            )}
          >
            {data.prompt || 'No prompt yet'}
          </p>
        </div>
      ) : null}
      <Handle type="source" position={Position.Right} className="step-handle" />
    </div>
  );
}
