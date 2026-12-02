import { Bot, Hand, Pencil, Play, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Workflow } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { timeAgo, pluralize } from '@/lib/format';
import { countKinds } from '../lib/graph';

export function WorkflowCard({
  workflow,
  onRun,
  onDelete,
}: {
  workflow: Workflow;
  onRun: () => void;
  onDelete: () => void;
}) {
  const { agents, approvals } = countKinds(workflow.graph);

  return (
    <Card className="group flex flex-col transition-shadow hover:shadow-md">
      <Link to={`/workflows/${workflow.id}`} className="flex-1 p-5">
        <h3 className="truncate text-[15px] font-semibold text-zinc-900 group-hover:text-brand-700 dark:text-zinc-100 dark:group-hover:text-brand-300">
          {workflow.name}
        </h3>
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-zinc-500 dark:text-zinc-400">
          {workflow.description || 'No description'}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Bot className="h-3.5 w-3.5" /> {pluralize(agents, 'agent')}
          </span>
          {approvals ? (
            <span className="inline-flex items-center gap-1">
              <Hand className="h-3.5 w-3.5" />{' '}
              {pluralize(approvals, 'approval')}
            </span>
          ) : null}
          <span className="ml-auto">
            Updated {timeAgo(workflow.updated_at)}
          </span>
        </div>
      </Link>
      <div className="flex items-center gap-1 border-t border-zinc-100 px-3 py-2 dark:border-zinc-800">
        <Button
          size="sm"
          variant="ghost"
          onClick={onRun}
          disabled={!agents && !approvals}
        >
          <Play className="h-3.5 w-3.5" /> Run
        </Button>
        <Link to={`/workflows/${workflow.id}`}>
          <Button size="sm" variant="ghost">
            <Pencil className="h-3.5 w-3.5" /> Edit
          </Button>
        </Link>
        <Button
          size="icon"
          variant="ghost"
          className="ml-auto text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
          onClick={onDelete}
          aria-label={`Delete ${workflow.name}`}
          title="Delete"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
      </div>
    </Card>
  );
}
