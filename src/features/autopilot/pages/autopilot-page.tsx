import {
  ArrowRight,
  FlaskConical,
  MessageSquareWarning,
  Search,
  UserCheck,
  Wand2,
  type LucideIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageContainer } from '@/app/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/states';
import { timeAgo } from '@/lib/format';
import { ImprovementBadge } from '../components/improvement-badge';
import { summarize } from '../lib/summary';
import { useImprovements } from '../queries';

const LOOP: Array<{ icon: LucideIcon; title: string; text: string }> = [
  {
    icon: MessageSquareWarning,
    title: 'You flag a bad result',
    text: 'Rate a run with a thumbs down, or reject it at an approval step, and say what was wrong.',
  },
  {
    icon: Search,
    title: 'Autopilot finds the cause',
    text: 'It reads every step of the run and pinpoints the agent that introduced the problem.',
  },
  {
    icon: FlaskConical,
    title: 'It proves the fix',
    text: 'It rewrites that agent’s instructions, re-runs the same input, and has an impartial AI judge compare the results.',
  },
  {
    icon: UserCheck,
    title: 'You decide',
    text: 'Review the diff and the evidence, then apply it in one click. Every change can be reverted.',
  },
];

export function AutopilotPage() {
  const improvements = useImprovements();
  const items = improvements.data ?? [];

  return (
    <PageContainer>
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <Wand2 className="h-6 w-6 text-violet-500" /> Autopilot
          </span>
        }
        description="Workflows that improve themselves from human feedback, with proof before anything changes."
      />

      <Card className="mb-6 overflow-hidden">
        <ol className="grid divide-y divide-zinc-100 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x dark:divide-zinc-800">
          {LOOP.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="p-5">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-zinc-400">
                  Step {i + 1}
                </span>
              </div>
              <p className="mt-3 text-sm font-semibold">{title}</p>
              <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                {text}
              </p>
            </li>
          ))}
        </ol>
      </Card>

      {improvements.isPending ? (
        <Spinner />
      ) : improvements.isError ? (
        <ErrorState
          error={improvements.error}
          onRetry={() => void improvements.refetch()}
        />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={Wand2}
            title="No improvements yet"
            description="Open a finished run, choose “Needs work” and say what was wrong. Then click “Fix with Autopilot”."
            action={
              <Link to="/executions">
                <Button variant="primary">
                  Go to runs <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {items.map((improvement) => {
              const s = summarize(improvement.results ?? []);
              return (
                <li key={improvement.id}>
                  <Link
                    to={`/autopilot/${improvement.id}`}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-zinc-50 dark:hover:bg-zinc-800/40"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {improvement.workflow?.name ??
                          `Workflow ${improvement.workflow_id}`}
                      </p>
                      <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                        {improvement.summary ??
                          `“${improvement.cases[0]?.feedback ?? ''}”`}
                      </p>
                    </div>
                    {s.judged ? (
                      <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                        Quality {s.avgBefore?.toFixed(1)} →{' '}
                        {s.avgAfter?.toFixed(1)}
                      </span>
                    ) : null}
                    <ImprovementBadge status={improvement.status} />
                    <span className="w-24 text-right text-xs text-zinc-400">
                      {timeAgo(improvement.created_at)}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </PageContainer>
  );
}
