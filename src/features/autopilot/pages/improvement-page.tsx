import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  FlaskConical,
  Gavel,
  Lightbulb,
  Loader2,
  MessageSquareQuote,
  RotateCcw,
  Search,
  UserCheck,
  Wand2,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { ApiError, errorMessage } from '@/api/client';
import type { CaseResult, Improvement, ImprovementStatus } from '@/api/types';
import { PageContainer } from '@/app/layout/app-shell';
import { NotFoundPage } from '@/app/route-error';
import { Badge, type Tone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { ErrorState, Spinner } from '@/components/ui/states';
import { cn } from '@/lib/cn';
import { timeAgo, usd } from '@/lib/format';
import { ImprovementBadge } from '../components/improvement-badge';
import { PromptDiff } from '../components/prompt-diff';
import { summarize } from '../lib/summary';
import {
  useImprovement,
  useImprovementAction,
  useStartImprovement,
} from '../queries';

export function ImprovementPage() {
  const id = Number(useParams().id);
  const improvement = useImprovement(id);

  if (improvement.isPending) return <Spinner label="Loading…" />;
  if (improvement.isError) {
    if (
      improvement.error instanceof ApiError &&
      improvement.error.status === 404
    ) {
      return <NotFoundPage />;
    }
    return (
      <PageContainer>
        <ErrorState
          error={improvement.error}
          onRetry={() => void improvement.refetch()}
        />
      </PageContainer>
    );
  }
  return <ImprovementView improvement={improvement.data} />;
}

// ---- progress -------------------------------------------------------------

const STAGES: Array<{
  key: string;
  label: string;
  icon: LucideIcon;
  activeText: string;
}> = [
  {
    key: 'diagnosing',
    label: 'Diagnose',
    icon: Search,
    activeText: 'Reading every step of the run to find where it went wrong…',
  },
  {
    key: 'testing',
    label: 'Test on real inputs',
    icon: FlaskConical,
    activeText: 'Replaying the failing input with the new instructions…',
  },
  {
    key: 'judging',
    label: 'Judge',
    icon: Gavel,
    activeText: 'Comparing the original and new results against your feedback…',
  },
  {
    key: 'ready',
    label: 'Your review',
    icon: UserCheck,
    activeText: 'Waiting for you to apply or dismiss the fix.',
  },
];

function stageIndex(status: ImprovementStatus) {
  if (status === 'applied' || status === 'dismissed') return STAGES.length;
  const i = STAGES.findIndex((s) => s.key === status);
  return i === -1 ? -1 : i;
}

function Progress({ status }: { status: ImprovementStatus }) {
  const current = stageIndex(status);
  const failed = status === 'failed';
  return (
    <Card className="p-5">
      <ol className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {STAGES.map((stage, i) => {
          const done = i < current;
          const active = i === current && !failed;
          const Icon = active && i < 3 ? Loader2 : done ? Check : stage.icon;
          return (
            <li key={stage.key} className="flex items-center gap-3">
              <span
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm',
                  done &&
                    'border-emerald-500 bg-emerald-500 text-white dark:border-emerald-400 dark:bg-emerald-500',
                  active &&
                    'border-violet-500 bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300',
                  !done &&
                    !active &&
                    'border-zinc-200 text-zinc-400 dark:border-zinc-700',
                )}
              >
                <Icon
                  className={cn('h-4 w-4', active && i < 3 && 'animate-spin')}
                />
              </span>
              <span
                className={cn(
                  'text-sm',
                  active
                    ? 'font-semibold text-zinc-900 dark:text-zinc-100'
                    : 'text-zinc-500 dark:text-zinc-400',
                )}
              >
                {stage.label}
              </span>
            </li>
          );
        })}
      </ol>
      {current >= 0 && current < STAGES.length && !failed ? (
        <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">
          {STAGES[current].activeText}
        </p>
      ) : null}
    </Card>
  );
}

// ---- outcome --------------------------------------------------------------

function Outcome({ improvement }: { improvement: Improvement }) {
  const s = summarize(improvement.results ?? []);
  if (!s.judged) return null;
  const good = s.improved > 0 && s.worse === 0;
  const costDelta =
    s.costBefore && s.costAfter != null
      ? Math.round(((s.costAfter - s.costBefore) / s.costBefore) * 100)
      : null;

  return (
    <Card
      className={cn(
        'overflow-hidden',
        good
          ? 'border-emerald-200 dark:border-emerald-500/30'
          : 'border-amber-200 dark:border-amber-500/30',
      )}
    >
      <div
        className={cn(
          'grid gap-6 p-6 sm:grid-cols-[1.4fr_1fr_1fr]',
          good
            ? 'bg-gradient-to-br from-emerald-50 to-white dark:from-emerald-500/10 dark:to-zinc-900'
            : 'bg-gradient-to-br from-amber-50 to-white dark:from-amber-500/10 dark:to-zinc-900',
        )}
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            Result of the test
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {good
              ? `Better in ${s.improved} of ${s.judged} replay${s.judged === 1 ? '' : 's'}`
              : s.worse
                ? `Worse in ${s.worse} of ${s.judged} replay${s.judged === 1 ? '' : 's'}`
                : 'No clear improvement'}
          </p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {good
              ? 'The fix resolved the problem on the same inputs that failed.'
              : 'Review the evidence before deciding.'}
          </p>
        </div>
        <Metric
          label="Quality (judge, out of 10)"
          before={s.avgBefore?.toFixed(1)}
          after={s.avgAfter?.toFixed(1)}
          tone={good ? 'success' : 'warning'}
        />
        <Metric
          label="Cost per run"
          before={usd(s.costBefore)}
          after={usd(s.costAfter)}
          note={
            costDelta === null
              ? undefined
              : `${costDelta > 0 ? '+' : ''}${costDelta}%`
          }
        />
      </div>
    </Card>
  );
}

function Metric({
  label,
  before,
  after,
  note,
  tone,
}: {
  label: string;
  before?: string;
  after?: string;
  note?: string;
  tone?: Tone;
}) {
  return (
    <div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">{label}</p>
      <p className="mt-1 flex items-center gap-2 text-2xl font-semibold tabular-nums tracking-tight">
        <span className="text-zinc-400 line-through decoration-1">
          {before ?? '—'}
        </span>
        <ArrowRight className="h-4 w-4 text-zinc-400" />
        <span
          className={cn(
            tone === 'success' && 'text-emerald-600 dark:text-emerald-400',
            tone === 'warning' && 'text-amber-600 dark:text-amber-400',
          )}
        >
          {after ?? '—'}
        </span>
      </p>
      {note ? (
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          {note}
        </p>
      ) : null}
    </div>
  );
}

// ---- evidence -------------------------------------------------------------

const VERDICT: Record<
  NonNullable<CaseResult['verdict']>,
  { label: string; tone: Tone }
> = {
  improved: { label: 'Improved', tone: 'success' },
  same: { label: 'No clear difference', tone: 'neutral' },
  worse: { label: 'Worse', tone: 'danger' },
  error: { label: 'Couldn’t test', tone: 'danger' },
};

function ScoreBar({
  label,
  score,
  tone,
}: {
  label: string;
  score?: number;
  tone: 'old' | 'new';
}) {
  return (
    <div className="flex items-center gap-3 text-xs">
      <span className="w-16 shrink-0 text-zinc-500 dark:text-zinc-400">
        {label}
      </span>
      <div className="h-2 flex-1 rounded-full bg-zinc-100 dark:bg-zinc-800">
        <div
          className={cn(
            'h-full rounded-full',
            tone === 'new' ? 'bg-violet-500' : 'bg-zinc-400 dark:bg-zinc-500',
          )}
          style={{ width: `${((score ?? 0) / 10) * 100}%` }}
        />
      </div>
      <span className="w-8 text-right font-mono tabular-nums">
        {score ?? '—'}
      </span>
    </div>
  );
}

function Evidence({ improvement }: { improvement: Improvement }) {
  const results = improvement.results ?? [];
  return (
    <Card>
      <CardHeader
        title="Evidence"
        description="Each failing input was re-run with the new instructions and scored by an impartial AI judge, which sees the two results in random order."
      />
      {results.length === 0 ? (
        <p className="p-5 text-sm text-zinc-500">
          The test runs will appear here.
        </p>
      ) : (
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {results.map((result, i) => {
            const c = improvement.cases[i];
            const verdict = result.verdict ? VERDICT[result.verdict] : null;
            return (
              <li key={result.executionId} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      Input
                    </p>
                    <p className="text-sm font-medium">{c?.input}</p>
                  </div>
                  {verdict ? (
                    <Badge tone={verdict.tone}>{verdict.label}</Badge>
                  ) : (
                    <Badge
                      tone="info"
                      icon={<Loader2 className="h-3 w-3 animate-spin" />}
                    >
                      {improvement.status === 'judging' ? 'Judging' : 'Running'}
                    </Badge>
                  )}
                </div>
                {result.scoreBefore != null ? (
                  <div className="space-y-1.5">
                    <ScoreBar
                      label="Original"
                      score={result.scoreBefore}
                      tone="old"
                    />
                    <ScoreBar
                      label="With fix"
                      score={result.scoreAfter}
                      tone="new"
                    />
                  </div>
                ) : null}
                {result.reasoning ? (
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    <Gavel className="mr-1.5 inline h-3.5 w-3.5 text-zinc-400" />
                    {result.reasoning}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                  <Link
                    to={`/executions/${result.executionId}`}
                    className="inline-flex items-center gap-1 text-zinc-600 hover:text-brand-700 dark:text-zinc-400 dark:hover:text-brand-300"
                  >
                    Original run #{result.executionId} ·{' '}
                    {usd(result.costBefore)}
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  {result.trialExecutionId ? (
                    <Link
                      to={`/executions/${result.trialExecutionId}`}
                      className="inline-flex items-center gap-1 text-zinc-600 hover:text-brand-700 dark:text-zinc-400 dark:hover:text-brand-300"
                    >
                      Test run #{result.trialExecutionId}
                      {result.costAfter != null
                        ? ` · ${usd(result.costAfter)}`
                        : ''}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

// ---- page -----------------------------------------------------------------

function ImprovementView({ improvement }: { improvement: Improvement }) {
  const navigate = useNavigate();
  const apply = useImprovementAction(improvement.id, 'apply');
  const revert = useImprovementAction(improvement.id, 'revert');
  const dismiss = useImprovementAction(improvement.id, 'dismiss');
  const retry = useStartImprovement();
  const workflowName =
    improvement.workflow?.name ?? `Workflow ${improvement.workflow_id}`;

  const run = (action: typeof apply, message: string) =>
    action.mutate(undefined, {
      onSuccess: () => toast.success(message),
      onError: (error) => toast.error(errorMessage(error)),
    });

  return (
    <PageContainer>
      <div className="mb-6">
        <Link
          to="/autopilot"
          className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Autopilot
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-semibold tracking-tight">
                Fixing “{workflowName}”
              </h1>
              <ImprovementBadge status={improvement.status} />
            </div>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Started {timeAgo(improvement.created_at)} from{' '}
              {improvement.cases.length === 1
                ? `run #${improvement.cases[0].executionId}`
                : `${improvement.cases.length} runs`}
            </p>
          </div>
          <div className="flex gap-2">
            <Link to={`/workflows/${improvement.workflow_id}`}>
              <Button variant="secondary">Open workflow</Button>
            </Link>
            {improvement.status === 'ready' ? (
              <>
                <Button
                  variant="secondary"
                  loading={dismiss.isPending}
                  onClick={() => run(dismiss, 'Dismissed')}
                >
                  <X className="h-4 w-4" /> Dismiss
                </Button>
                <Button
                  className="bg-violet-600 text-white hover:bg-violet-700 dark:bg-violet-500 dark:text-white dark:hover:bg-violet-400"
                  variant="primary"
                  loading={apply.isPending}
                  onClick={() => run(apply, 'Fix applied to the workflow')}
                >
                  <Check className="h-4 w-4" /> Apply fix
                </Button>
              </>
            ) : null}
            {improvement.status === 'applied' ? (
              <Button
                variant="secondary"
                loading={revert.isPending}
                onClick={() =>
                  run(revert, 'Reverted to the previous instructions')
                }
              >
                <RotateCcw className="h-4 w-4" /> Revert
              </Button>
            ) : null}
            {improvement.status === 'failed' ? (
              <Button
                variant="primary"
                loading={retry.isPending}
                onClick={() =>
                  retry.mutate(
                    {
                      workflowId: improvement.workflow_id,
                      executionIds: improvement.cases.map((c) => c.executionId),
                    },
                    {
                      onSuccess: (next) => navigate(`/autopilot/${next.id}`),
                      onError: (error) => toast.error(errorMessage(error)),
                    },
                  )
                }
              >
                <Wand2 className="h-4 w-4" /> Try again
              </Button>
            ) : null}
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {improvement.status === 'failed' ? (
          <ErrorState
            error={
              new Error(improvement.error ?? 'Autopilot could not fix this.')
            }
          />
        ) : (
          <Progress status={improvement.status} />
        )}

        {improvement.status === 'dismissed' ? (
          <p className="rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
            Dismissed{improvement.error ? `: ${improvement.error}` : ''}. The
            workflow was not changed.
          </p>
        ) : null}

        {improvement.status === 'applied' ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
            <Check className="h-4 w-4" />
            Applied {timeAgo(improvement.applied_at)}. New runs of “
            {workflowName}” use the improved instructions.
          </div>
        ) : null}

        <Outcome improvement={improvement} />

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader title="What went wrong" />
            <div className="space-y-4 p-5">
              {improvement.cases.map((c) => (
                <div key={c.executionId} className="flex gap-3">
                  <MessageSquareQuote className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
                  <div className="min-w-0">
                    <p className="whitespace-pre-wrap text-sm italic text-zinc-700 dark:text-zinc-300">
                      “{c.feedback}”
                    </p>
                    <Link
                      to={`/executions/${c.executionId}`}
                      className="text-xs text-zinc-500 hover:text-brand-700 dark:hover:text-brand-300"
                    >
                      Run #{c.executionId} · {c.input}
                    </Link>
                  </div>
                </div>
              ))}
              {improvement.root_cause ? (
                <div className="flex gap-3 rounded-lg bg-zinc-50 p-3 dark:bg-zinc-800/50">
                  <Search className="mt-0.5 h-4 w-4 shrink-0 text-violet-500" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                      Root cause
                    </p>
                    <p className="mt-1 text-sm text-zinc-700 dark:text-zinc-300">
                      {improvement.root_cause}
                    </p>
                  </div>
                </div>
              ) : improvement.status === 'diagnosing' ? (
                <Spinner className="py-4" label="Diagnosing…" />
              ) : null}
            </div>
          </Card>

          <Card>
            <CardHeader
              title="Proposed fix"
              description={improvement.summary ?? undefined}
            />
            <div className="space-y-5 p-5">
              {improvement.changes?.length ? (
                improvement.changes.map((change) => (
                  <div key={change.nodeId} className="space-y-2">
                    <p className="text-sm font-semibold">
                      Instructions for “{change.label}”
                    </p>
                    <PromptDiff before={change.before} after={change.after} />
                    <p className="flex gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <Lightbulb className="h-3.5 w-3.5 shrink-0" />
                      {change.rationale}
                    </p>
                  </div>
                ))
              ) : improvement.status === 'diagnosing' ? (
                <Spinner className="py-4" label="Writing the fix…" />
              ) : (
                <p className="text-sm text-zinc-500">No changes proposed.</p>
              )}
            </div>
          </Card>
        </div>

        {improvement.status !== 'diagnosing' &&
        improvement.status !== 'failed' ? (
          <Evidence improvement={improvement} />
        ) : null}
      </div>
    </PageContainer>
  );
}
