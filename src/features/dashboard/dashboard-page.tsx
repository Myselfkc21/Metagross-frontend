import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  Hand,
  Play,
  Plus,
  Wand2,
  Workflow,
  type LucideIcon,
} from 'lucide-react';
import { useImprovements } from '@/features/autopilot/queries';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/app/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/states';
import { ExecutionsTable } from '@/features/executions/components/executions-table';
import { useAnalytics, useExecutions } from '@/features/executions/queries';
import { CreateWorkflowDialog } from '@/features/workflows/components/create-workflow-dialog';
import {
  RunWorkflowDialog,
  type RunTarget,
} from '@/features/workflows/components/run-workflow-dialog';
import { countKinds } from '@/features/workflows/lib/graph';
import { useWorkflows } from '@/features/workflows/queries';
import { percent, pluralize, timeAgo, usd } from '@/lib/format';

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
        <Icon className="h-4 w-4 text-zinc-400" />
      </div>
      <p className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">
        {value}
      </p>
      {hint ? (
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          {hint}
        </p>
      ) : null}
    </Card>
  );
}

/** Tested fixes from Autopilot that are waiting for a decision. */
function AutopilotSuggestions() {
  const improvements = useImprovements();
  const ready = (improvements.data ?? []).filter((i) => i.status === 'ready');
  if (!ready.length) return null;

  return (
    <Card className="border-violet-200 dark:border-violet-500/30">
      <CardHeader
        title="Autopilot has tested fixes for you"
        description="Each was proven on the runs people flagged. Review the evidence and apply in one click."
      />
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {ready.slice(0, 3).map((improvement) => (
          <li key={improvement.id}>
            <Link
              to={`/autopilot/${improvement.id}`}
              className="flex items-center gap-3 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            >
              <Wand2 className="h-4 w-4 shrink-0 text-violet-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {improvement.workflow?.name}
                </span>
                <span className="block truncate text-xs text-zinc-500">
                  {improvement.summary}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-zinc-400" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function NeedsAttention() {
  const awaiting = useExecutions(
    { status: 'awaiting_approval', limit: 5 },
    { live: true },
  );
  const items = awaiting.data?.items ?? [];
  if (!items.length) return null;

  return (
    <Card className="border-amber-300 dark:border-amber-500/30">
      <CardHeader
        title="Waiting for your approval"
        description="These runs are paused until someone approves or rejects a step."
      />
      <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
        {items.map((execution) => (
          <li key={execution.id}>
            <Link
              to={`/executions/${execution.id}`}
              className="flex items-center gap-3 px-5 py-3 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
            >
              <Hand className="h-4 w-4 text-amber-500" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">
                  {execution.workflow?.name}{' '}
                  <span className="font-mono font-normal text-zinc-400">
                    #{execution.id}
                  </span>
                </span>
                <span className="block truncate text-xs text-zinc-500">
                  {execution.input}
                </span>
              </span>
              <span className="text-xs text-zinc-500">
                {timeAgo(execution.start_time)}
              </span>
              <ArrowRight className="h-4 w-4 text-zinc-400" />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function GettingStarted({ onCreate }: { onCreate: () => void }) {
  const steps = [
    [
      'Design',
      'Lay out agents on a canvas and connect them. Unconnected steps run in parallel.',
    ],
    [
      'Run',
      'Give the workflow an input. Each step gets it plus the output of the steps before it.',
    ],
    [
      'Watch & approve',
      'Follow every step live, and approve or reject at human checkpoints.',
    ],
  ];
  return (
    <Card className="overflow-hidden">
      <div className="bg-gradient-to-br from-brand-50 via-white to-white p-8 dark:from-brand-500/10 dark:via-zinc-900 dark:to-zinc-900">
        <h2 className="text-lg font-semibold">
          Build your first multi-agent workflow
        </h2>
        <p className="mt-1 max-w-xl text-sm text-zinc-600 dark:text-zinc-400">
          Start from a template: a research brief with parallel agents, or a
          content pipeline with a human approval step.
        </p>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {steps.map(([title, text], i) => (
            <li key={title} className="flex gap-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-semibold text-white dark:bg-brand-500 dark:text-zinc-950">
                {i + 1}
              </span>
              <span>
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {text}
                </span>
              </span>
            </li>
          ))}
        </ol>
        <Button variant="primary" className="mt-6" onClick={onCreate}>
          <Plus className="h-4 w-4" /> Create a workflow
        </Button>
      </div>
    </Card>
  );
}

function YourWorkflows() {
  const workflows = useWorkflows({ limit: 5 });
  const [runTarget, setRunTarget] = useState<RunTarget | null>(null);
  const items = workflows.data?.items ?? [];

  return (
    <Card>
      <CardHeader
        title="Your workflows"
        action={
          <Link to="/workflows">
            <Button size="sm" variant="ghost">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        }
      />
      {workflows.isPending ? (
        <Spinner />
      ) : items.length ? (
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {items.map((workflow) => {
            const { agents, approvals } = countKinds(workflow.graph);
            return (
              <li
                key={workflow.id}
                className="flex items-center gap-3 px-5 py-3"
              >
                <Link
                  to={`/workflows/${workflow.id}`}
                  className="group min-w-0 flex-1"
                >
                  <span className="block truncate text-sm font-medium group-hover:text-brand-700 dark:group-hover:text-brand-300">
                    {workflow.name}
                  </span>
                  <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                    {pluralize(agents + approvals, 'step')} · updated{' '}
                    {timeAgo(workflow.updated_at)}
                  </span>
                </Link>
                <Button
                  size="icon"
                  variant="ghost"
                  title={`Run ${workflow.name}`}
                  aria-label={`Run ${workflow.name}`}
                  disabled={!agents && !approvals}
                  onClick={() => setRunTarget(workflow)}
                >
                  <Play className="h-3.5 w-3.5" />
                </Button>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={Workflow} title="No workflows yet" />
      )}
      <RunWorkflowDialog
        target={runTarget}
        onClose={() => setRunTarget(null)}
      />
    </Card>
  );
}

export function DashboardPage() {
  const stats = useAnalytics(30);
  const recent = useExecutions({ limit: 6 }, { live: true });
  const [creating, setCreating] = useState(false);

  const s = stats.data;
  const isNew = s && s.totals.workflows === 0;

  return (
    <PageContainer>
      <PageHeader
        title="Dashboard"
        description="An overview of your workflows and how their runs are going."
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New workflow
          </Button>
        }
      />

      {stats.isError ? (
        <ErrorState
          error={stats.error}
          onRetry={() => void stats.refetch()}
          className="mb-6"
        />
      ) : null}

      <div className="space-y-6">
        {isNew ? <GettingStarted onCreate={() => setCreating(true)} /> : null}

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Workflows"
            icon={Workflow}
            value={s?.totals.workflows ?? '—'}
          />
          <StatCard
            label="Runs"
            icon={Activity}
            value={s?.totals.runs ?? '—'}
            hint={
              s
                ? `Last 30 days · ${s.totals.byStatus.running + s.totals.byStatus.awaiting_approval} in progress`
                : undefined
            }
          />
          <StatCard
            label="Success rate"
            icon={CheckCircle2}
            value={percent(s?.totals.successRate)}
            hint="Completed vs. failed runs"
          />
          <StatCard
            label="Spend"
            icon={CircleDollarSign}
            value={s ? usd(s.totals.costUsd) : '—'}
            hint={
              s?.totals.avgCostPerRunUsd != null
                ? `Last 30 days · ${usd(s.totals.avgCostPerRunUsd)} per run`
                : 'Last 30 days'
            }
          />
        </div>

        <NeedsAttention />
        <AutopilotSuggestions />

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader
              title="Recent runs"
              action={
                <Link to="/executions">
                  <Button size="sm" variant="ghost">
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </Link>
              }
            />
            {recent.isPending ? (
              <Spinner />
            ) : recent.isError ? (
              <ErrorState
                className="m-4"
                error={recent.error}
                onRetry={() => void recent.refetch()}
              />
            ) : recent.data.items.length ? (
              <ExecutionsTable
                executions={recent.data.items}
                showWorkflow
                compact
              />
            ) : (
              <EmptyState
                icon={Activity}
                title="No runs yet"
                description="Open a workflow and press Run. Its progress will show up here."
              />
            )}
          </Card>
          <YourWorkflows />
        </div>
      </div>

      <CreateWorkflowDialog
        open={creating}
        onClose={() => setCreating(false)}
      />
    </PageContainer>
  );
}
