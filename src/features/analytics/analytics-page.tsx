import { BarChart3, Hand } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Analytics } from '@/api/types';
import { PageContainer } from '@/app/layout/app-shell';
import { Card, CardHeader } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/states';
import { useAnalytics } from '@/features/executions/queries';
import { cn } from '@/lib/cn';
import { compactNumber, duration, percent, usd } from '@/lib/format';
import { RunsChart, ShareBar, SpendChart } from './charts';

const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];

function RangePicker({
  value,
  onChange,
}: {
  value: Range;
  onChange: (value: Range) => void;
}) {
  return (
    <div
      className="flex rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800"
      role="radiogroup"
      aria-label="Time range"
    >
      {RANGES.map((days) => (
        <button
          key={days}
          type="button"
          role="radio"
          aria-checked={value === days}
          onClick={() => onChange(days)}
          className={cn(
            'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
            value === days
              ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200',
          )}
        >
          {days} days
        </button>
      ))}
    </div>
  );
}

function Tile({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card className="p-4">
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums tracking-tight">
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

function WorkflowTable({ rows }: { rows: Analytics['byWorkflow'] }) {
  const max = Math.max(0, ...rows.map((r) => r.costUsd));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <th className="px-5 py-2.5 font-medium">Workflow</th>
            <th className="px-3 py-2.5 text-right font-medium">Runs</th>
            <th className="px-3 py-2.5 text-right font-medium">Success</th>
            <th className="px-3 py-2.5 text-right font-medium">Avg. time</th>
            <th className="px-3 py-2.5 text-right font-medium">Avg. cost</th>
            <th className="w-[28%] px-5 py-2.5 font-medium">Total cost</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {rows.map((row) => (
            <tr key={row.workflowId}>
              <td className="max-w-[200px] truncate px-5 py-3 font-medium">
                <Link
                  to={`/executions?workflow=${row.workflowId}`}
                  className="hover:text-brand-700 dark:hover:text-brand-300"
                >
                  {row.name}
                </Link>
              </td>
              <td className="px-3 py-3 text-right tabular-nums">{row.runs}</td>
              <td className="px-3 py-3 text-right tabular-nums">
                {percent(row.successRate)}
              </td>
              <td className="px-3 py-3 text-right tabular-nums">
                {duration(
                  row.avgDurationSeconds == null
                    ? null
                    : row.avgDurationSeconds * 1000,
                  { coarse: true },
                )}
              </td>
              <td className="px-3 py-3 text-right font-mono text-xs tabular-nums">
                {usd(row.avgCostUsd)}
              </td>
              <td className="px-5 py-3">
                <div className="flex items-center gap-3">
                  <ShareBar value={row.costUsd} max={max} />
                  <span className="w-16 shrink-0 text-right font-mono text-xs tabular-nums">
                    {usd(row.costUsd)}
                  </span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ModelTable({ rows }: { rows: Analytics['byModel'] }) {
  const max = Math.max(0, ...rows.map((r) => r.costUsd));
  return (
    <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
      {rows.map((row) => (
        <li key={row.model} className="px-5 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-mono text-sm">{row.model}</span>
            <span className="font-mono text-xs tabular-nums">
              {usd(row.costUsd)}
            </span>
          </div>
          <div className="mt-1.5">
            <ShareBar value={row.costUsd} max={max} />
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            {row.steps} steps · {compactNumber(row.promptTokens)} in ·{' '}
            {compactNumber(row.completionTokens)} out
          </p>
        </li>
      ))}
    </ul>
  );
}

function ApprovalsCard({ approvals }: { approvals: Analytics['approvals'] }) {
  const decided = approvals.approved + approvals.rejected;
  const items = [
    { label: 'Approval rate', value: percent(approvals.approvalRate) },
    {
      label: 'Avg. time to decide',
      value: duration(
        approvals.avgWaitSeconds == null
          ? null
          : approvals.avgWaitSeconds * 1000,
        { coarse: true },
      ),
    },
    { label: 'Approved', value: String(approvals.approved) },
    { label: 'Rejected', value: String(approvals.rejected) },
  ];
  return (
    <Card>
      <CardHeader
        title="Human in the loop"
        description="How approval checkpoints are being used."
      />
      {decided === 0 && approvals.pending === 0 ? (
        <EmptyState
          className="py-8"
          icon={Hand}
          title="No approvals yet"
          description="Add an approval step to a workflow to see review metrics here."
        />
      ) : (
        <div className="p-5">
          <dl className="grid grid-cols-2 gap-4">
            {items.map((item) => (
              <div key={item.label}>
                <dt className="text-xs text-zinc-500 dark:text-zinc-400">
                  {item.label}
                </dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
          {approvals.pending ? (
            <Link
              to="/executions?status=awaiting_approval"
              className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:bg-amber-500/10 dark:text-amber-200 dark:hover:bg-amber-500/20"
            >
              <Hand className="h-3.5 w-3.5" />
              {approvals.pending} waiting for a decision
            </Link>
          ) : null}
        </div>
      )}
    </Card>
  );
}

export function AnalyticsPage() {
  const [params, setParams] = useSearchParams();
  const requested = Number(params.get('days'));
  const days: Range = (RANGES as readonly number[]).includes(requested)
    ? (requested as Range)
    : 30;
  const analytics = useAnalytics(days);
  const data = analytics.data;

  return (
    <PageContainer>
      <PageHeader
        title="Analytics"
        description="What your workflows cost, how reliable they are, and where people step in."
        actions={
          <RangePicker
            value={days}
            onChange={(d) => setParams({ days: String(d) }, { replace: true })}
          />
        }
      />

      {analytics.isPending ? (
        <Spinner label="Crunching the numbers…" />
      ) : analytics.isError ? (
        <ErrorState
          error={analytics.error}
          onRetry={() => void analytics.refetch()}
        />
      ) : data && data.totals.runs === 0 ? (
        <Card>
          <EmptyState
            icon={BarChart3}
            title={`No runs in the last ${days} days`}
            description="Run a workflow and its cost, tokens and outcome will show up here."
          />
        </Card>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Tile
              label="Spend"
              value={usd(data.totals.costUsd)}
              hint="Estimated"
            />
            <Tile label="Runs" value={String(data.totals.runs)} />
            <Tile
              label="Success rate"
              value={percent(data.totals.successRate)}
              hint="Completed vs. failed"
            />
            <Tile
              label="Avg. duration"
              value={duration(
                data.totals.avgDurationSeconds == null
                  ? null
                  : data.totals.avgDurationSeconds * 1000,
                { coarse: true },
              )}
            />
            <Tile
              label="Avg. cost per run"
              value={usd(data.totals.avgCostPerRunUsd)}
            />
            <Tile
              label="Tokens"
              value={compactNumber(
                data.totals.promptTokens + data.totals.completionTokens,
              )}
              hint={`${compactNumber(data.totals.promptTokens)} in · ${compactNumber(data.totals.completionTokens)} out`}
            />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Spend per day"
                description="Estimated from model list prices."
              />
              <div className="p-4">
                <SpendChart daily={data.daily} />
              </div>
            </Card>
            <Card>
              <CardHeader title="Runs per day" description="By outcome." />
              <div className="p-4">
                <RunsChart daily={data.daily} />
              </div>
            </Card>
          </div>

          <Card>
            <CardHeader
              title="Cost by workflow"
              description="Workflows with runs in this period, most expensive first."
            />
            <WorkflowTable rows={data.byWorkflow} />
          </Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                title="Model mix"
                description="Spend and tokens by model across agent steps."
              />
              {data.byModel.length ? (
                <ModelTable rows={data.byModel} />
              ) : (
                <p className="p-5 text-sm text-zinc-500">No agent steps yet.</p>
              )}
            </Card>
            <ApprovalsCard approvals={data.approvals} />
          </div>
        </div>
      ) : null}
    </PageContainer>
  );
}
