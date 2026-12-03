import { useNavigate } from 'react-router-dom';
import type { Execution } from '@/api/types';
import { dateTime, duration, elapsed, timeAgo, usd } from '@/lib/format';
import { useNow } from '@/lib/use-now';
import { isActive } from '../status';
import { ExecutionStatusBadge } from '../status-badge';

/** Executions as rows; clicking a row opens it. */
export function ExecutionsTable({
  executions,
  showWorkflow = true,
  compact = false,
}: {
  executions: Execution[];
  showWorkflow?: boolean;
  /** Hides the input column, for narrow containers. */
  compact?: boolean;
}) {
  const navigate = useNavigate();
  const now = useNow(executions.some((e) => isActive(e.status)));

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <th className="px-5 py-2.5 font-medium">Run</th>
            {showWorkflow ? (
              <th className="px-3 py-2.5 font-medium">Workflow</th>
            ) : null}
            {compact ? null : (
              <th className="px-3 py-2.5 font-medium">Input</th>
            )}
            <th className="px-3 py-2.5 font-medium">Status</th>
            <th className="px-3 py-2.5 font-medium">Started</th>
            <th className="px-3 py-2.5 text-right font-medium">Cost</th>
            <th className="px-5 py-2.5 text-right font-medium">Duration</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {executions.map((execution) => (
            <tr
              key={execution.id}
              tabIndex={0}
              onClick={() => navigate(`/executions/${execution.id}`)}
              onKeyDown={(e) =>
                e.key === 'Enter' && navigate(`/executions/${execution.id}`)
              }
              className="cursor-pointer transition-colors hover:bg-zinc-50 focus:bg-zinc-50 focus:outline-none dark:hover:bg-zinc-800/40 dark:focus:bg-zinc-800/40"
            >
              <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                #{execution.id}
              </td>
              {showWorkflow ? (
                <td className="max-w-[180px] truncate px-3 py-3 font-medium text-zinc-900 dark:text-zinc-100">
                  {execution.workflow?.name ??
                    `Workflow ${execution.workflow_id}`}
                </td>
              ) : null}
              {compact ? null : (
                <td
                  className="max-w-[280px] truncate px-3 py-3 text-zinc-600 dark:text-zinc-400"
                  title={execution.input}
                >
                  {execution.input}
                </td>
              )}
              <td className="px-3 py-3">
                <ExecutionStatusBadge status={execution.status} />
              </td>
              <td
                className="whitespace-nowrap px-3 py-3 text-zinc-500 dark:text-zinc-400"
                title={dateTime(execution.start_time ?? execution.created_at)}
              >
                {timeAgo(execution.start_time ?? execution.created_at)}
              </td>
              <td
                className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400"
                title={`${(execution.prompt_tokens + execution.completion_tokens).toLocaleString()} tokens`}
              >
                {usd(execution.cost_usd)}
              </td>
              <td className="whitespace-nowrap px-5 py-3 text-right font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                {duration(
                  elapsed(execution.start_time, execution.end_time, now),
                  { coarse: true },
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
