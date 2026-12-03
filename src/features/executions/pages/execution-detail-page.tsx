import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
} from '@xyflow/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  Copy,
  Pencil,
  RotateCcw,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { RunFeedback } from '@/features/autopilot/components/run-feedback';
import { wasRejected } from '@/features/autopilot/lib/feedback';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ApiError, errorMessage } from '@/api/client';
import type { ExecutionDetail } from '@/api/types';
import { NotFoundPage } from '@/app/route-error';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Markdown } from '@/components/ui/markdown';
import { ErrorState, Spinner } from '@/components/ui/states';
import {
  RunWorkflowDialog,
  type RunTarget,
} from '@/features/workflows/components/run-workflow-dialog';
import {
  defaultEdgeOptions,
  nodeTypes,
} from '@/features/workflows/components/canvas-config';
import { toFlow, type StepNode } from '@/features/workflows/lib/graph';
import { cn } from '@/lib/cn';
import { compactNumber, dateTime, duration, elapsed, usd } from '@/lib/format';
import { useTheme } from '@/lib/theme';
import { useNow } from '@/lib/use-now';
import { ApprovalPanel } from '../components/approval-panel';
import { StepList } from '../components/step-list';
import {
  useExecutionStream,
  type StreamState,
} from '../hooks/use-execution-stream';
import { useCancelExecution, useExecution } from '../queries';
import { isActive } from '../status';
import { ExecutionStatusBadge } from '../status-badge';

export function ExecutionDetailPage() {
  const id = Number(useParams().id);
  const execution = useExecution(id);
  // Steps already running when a run is cancelled still finish, so keep
  // listening until nothing is in flight.
  const live =
    isActive(execution.data?.status) ||
    !!execution.data?.agents.some((step) => step.status === 'running');
  const stream = useExecutionStream(id, !!execution.data && live);

  if (execution.isPending) {
    return <Spinner className="flex-1" label="Loading execution…" />;
  }
  if (execution.isError) {
    if (execution.error instanceof ApiError && execution.error.status === 404) {
      return <NotFoundPage />;
    }
    return (
      <div className="p-8">
        <ErrorState
          error={execution.error}
          onRetry={() => void execution.refetch()}
        />
      </div>
    );
  }
  return (
    <ReactFlowProvider>
      <ExecutionView
        execution={execution.data}
        stream={live ? stream : 'closed'}
      />
    </ReactFlowProvider>
  );
}

function LiveIndicator({ state }: { state: StreamState }) {
  if (state === 'closed') return null;
  const live = state === 'live';
  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
      <span className="relative flex h-2 w-2">
        {live ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        ) : null}
        <span
          className={cn(
            'relative inline-flex h-2 w-2 rounded-full',
            live ? 'bg-emerald-500' : 'bg-amber-500',
          )}
        />
      </span>
      {live ? 'Live' : 'Reconnecting…'}
    </span>
  );
}

function ExecutionView({
  execution,
  stream,
}: {
  execution: ExecutionDetail;
  stream: StreamState;
}) {
  const active = isActive(execution.status);
  const now = useNow(
    active || execution.agents.some((step) => step.status === 'running'),
  );
  const { resolved: theme } = useTheme();
  const cancel = useCancelExecution(execution.id);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [runTarget, setRunTarget] = useState<RunTarget | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // The graph this run executed; older runs fall back to the current workflow.
  const graph = execution.graph ?? execution.workflow?.graph;
  const workflowName =
    execution.workflow?.name ?? `Workflow ${execution.workflow_id}`;
  const stepsById = useMemo(
    () => new Map(execution.agents.map((step) => [step.agent_id, step])),
    [execution.agents],
  );

  // Canvas: the workflow graph, coloured by this run's step statuses.
  const flow = useMemo(() => toFlow(graph), [graph]);
  const labels = useMemo(
    () => new Map(flow.nodes.map((n) => [n.id, n.data.label])),
    [flow.nodes],
  );
  const nodes: StepNode[] = flow.nodes.map((node) => ({
    ...node,
    selected: node.id === selectedId,
    data: { ...node.data, status: stepsById.get(node.id)?.status },
  }));
  const edges: Edge[] = flow.edges.map((edge) => {
    const source = stepsById.get(edge.source)?.status;
    const target = stepsById.get(edge.target)?.status;
    return {
      ...edge,
      className:
        target === 'running' || target === 'awaiting_approval'
          ? 'edge-active'
          : source === 'completed' &&
              target &&
              target !== 'queued' &&
              target !== 'skipped'
            ? 'edge-done'
            : undefined,
    };
  });

  // Steps in graph order, so the timeline reads like the canvas.
  const order = new Map(flow.nodes.map((n, i) => [n.id, i]));
  const steps = [...execution.agents].sort(
    (a, b) => (order.get(a.agent_id) ?? 1e9) - (order.get(b.agent_id) ?? 1e9),
  );
  const awaiting = steps.filter((s) => s.status === 'awaiting_approval');

  // The result is the output of the steps nothing else depends on.
  const sinks = flow.nodes.filter(
    (n) => !flow.edges.some((e) => e.source === n.id),
  );
  const results =
    execution.status === 'completed'
      ? sinks
          .map((n) => ({
            label: n.data.label,
            output: stepsById.get(n.id)?.output,
          }))
          .filter((r): r is { label: string; output: string } => !!r.output)
      : [];

  const total = elapsed(execution.start_time, execution.end_time, now);
  // Finished runs can be rated; that feedback is what Autopilot learns from.
  const canRate =
    execution.kind !== 'trial' &&
    (execution.status === 'completed' ||
      execution.status === 'failed' ||
      wasRejected(execution));

  return (
    <div className="flex min-h-[560px] flex-1 flex-col md:min-h-0">
      {/* Header */}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
        <Link to="/executions">
          <Button size="icon" variant="ghost" aria-label="Back to executions">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="truncate text-sm font-semibold">
              {workflowName}{' '}
              <span className="font-mono font-normal text-zinc-400">
                #{execution.id}
              </span>
            </h1>
            <ExecutionStatusBadge status={execution.status} />
            <LiveIndicator state={stream} />
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Started {dateTime(execution.start_time)} ·{' '}
            <span className="tabular-nums">
              {duration(total, { coarse: true })}
            </span>
            {execution.prompt_tokens + execution.completion_tokens > 0 ? (
              <span
                className="tabular-nums"
                title={`${execution.prompt_tokens.toLocaleString()} input + ${execution.completion_tokens.toLocaleString()} output tokens`}
              >
                {' · '}
                {usd(execution.cost_usd)} ·{' '}
                {compactNumber(
                  execution.prompt_tokens + execution.completion_tokens,
                )}{' '}
                tokens
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {active ? (
            <Button
              variant="danger-outline"
              onClick={() => setConfirmCancel(true)}
            >
              <Ban className="h-4 w-4" /> Cancel
            </Button>
          ) : null}
          <Link to={`/workflows/${execution.workflow_id}`}>
            <Button variant="secondary">
              <Pencil className="h-4 w-4" /> Edit workflow
            </Button>
          </Link>
          <Button
            variant="primary"
            onClick={() =>
              setRunTarget({
                id: execution.workflow_id,
                name: workflowName,
                input: execution.input,
              })
            }
          >
            <RotateCcw className="h-4 w-4" /> Run again
          </Button>
        </div>
      </header>

      {execution.error ? (
        <div
          className={cn(
            'flex items-start gap-2 border-b px-4 py-2.5 text-sm',
            execution.status === 'failed'
              ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200'
              : 'border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300',
          )}
          role="status"
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          {execution.error}
        </div>
      ) : null}

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* Canvas */}
        <div className="relative min-h-[300px] min-w-0 flex-1">
          {flow.nodes.length ? (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              defaultEdgeOptions={defaultEdgeOptions}
              colorMode={theme}
              nodesDraggable={false}
              nodesConnectable={false}
              onNodeClick={(_, node) =>
                setSelectedId((current) =>
                  current === node.id ? null : node.id,
                )
              }
              onPaneClick={() => setSelectedId(null)}
              fitView
              fitViewOptions={{ padding: 0.25, maxZoom: 1.1 }}
              proOptions={{ hideAttribution: true }}
            >
              <Background
                variant={BackgroundVariant.Dots}
                gap={20}
                size={1.2}
              />
              <Controls showInteractive={false} />
            </ReactFlow>
          ) : (
            <p className="p-8 text-sm text-zinc-500">
              The workflow graph for this run is no longer available.
            </p>
          )}
        </div>

        {/* Side panel */}
        <aside className="w-full shrink-0 overflow-y-auto border-t border-zinc-200 bg-white lg:w-[420px] lg:border-l lg:border-t-0 dark:border-zinc-800 dark:bg-zinc-900">
          {awaiting.length ? (
            <div className="space-y-3 p-4">
              {awaiting.map((step) => (
                <ApprovalPanel
                  key={step.id}
                  executionId={execution.id}
                  step={step}
                  label={labels.get(step.agent_id) ?? step.agent_id}
                />
              ))}
            </div>
          ) : null}

          {results.length ? (
            <section className="border-b border-zinc-200 p-4 dark:border-zinc-800">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold">
                  <Sparkles className="h-4 w-4 text-emerald-500" /> Result
                </h2>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    void navigator.clipboard.writeText(
                      results.map((r) => r.output).join('\n\n'),
                    );
                    toast.success('Copied to clipboard');
                  }}
                >
                  <Copy className="h-3.5 w-3.5" /> Copy
                </Button>
              </div>
              <div className="space-y-4 rounded-lg border border-emerald-200 bg-emerald-50/40 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
                {results.map((result) => (
                  <div key={result.label}>
                    {results.length > 1 ? (
                      <p className="mb-1 text-xs font-medium text-zinc-500">
                        {result.label}
                      </p>
                    ) : null}
                    <Markdown>{result.output}</Markdown>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {execution.kind === 'trial' && execution.improvement_id ? (
            <Link
              to={`/autopilot/${execution.improvement_id}`}
              className="flex items-center gap-2 border-b border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-900 hover:bg-violet-100 dark:border-violet-500/20 dark:bg-violet-500/10 dark:text-violet-200 dark:hover:bg-violet-500/20"
            >
              <Wand2 className="h-4 w-4 shrink-0" />
              <span className="flex-1">
                Autopilot test run: this replays a failing input with proposed
                instructions. Approval steps pass automatically.
              </span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : canRate ? (
            <RunFeedback execution={execution} />
          ) : null}

          <section className="border-b border-zinc-200 p-4 dark:border-zinc-800">
            <h2 className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Input
            </h2>
            <p className="whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
              {execution.input}
            </p>
          </section>

          <section>
            <h2 className="px-4 pb-1 pt-4 text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Steps
            </h2>
            <StepList
              steps={steps}
              labels={labels}
              selectedId={selectedId}
              onSelect={setSelectedId}
              now={now}
            />
          </section>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this run?"
        description="Steps already running will finish, but nothing new will start."
        confirmLabel="Cancel run"
        destructive
        loading={cancel.isPending}
        onClose={() => setConfirmCancel(false)}
        onConfirm={() =>
          cancel.mutate(undefined, {
            onSuccess: () => {
              toast.success('Run cancelled');
              setConfirmCancel(false);
            },
            onError: (error) => toast.error(errorMessage(error)),
          })
        }
      />
      <RunWorkflowDialog
        target={runTarget}
        onClose={() => setRunTarget(null)}
      />
    </div>
  );
}
