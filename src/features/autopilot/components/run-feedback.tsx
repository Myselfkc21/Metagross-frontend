import { ThumbsDown, ThumbsUp, Wand2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import type { ExecutionDetail } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import { wasRejected } from '../lib/feedback';
import { useRateExecution, useStartImprovement } from '../queries';

/**
 * Rate a finished run. A thumbs-down with a comment (or a rejection at an
 * approval step) can be handed to Autopilot to fix the workflow.
 */
export function RunFeedback({ execution }: { execution: ExecutionDetail }) {
  const navigate = useNavigate();
  const rate = useRateExecution(execution.id);
  const start = useStartImprovement();
  const [editing, setEditing] = useState(false);
  const [comment, setComment] = useState(execution.feedback ?? '');

  const fix = () =>
    start.mutate(
      { workflowId: execution.workflow_id, executionIds: [execution.id] },
      {
        onSuccess: (improvement) => {
          toast.success('Autopilot is diagnosing the run');
          navigate(`/autopilot/${improvement.id}`);
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  const save = (rating: 1 | -1, text?: string) =>
    rate.mutate(
      { rating, comment: text },
      {
        onSuccess: () => setEditing(false),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );

  const rejected = wasRejected(execution);
  const rated = execution.rating;
  const showForm = editing || (rated === -1 && !execution.feedback);

  return (
    <section className="border-b border-zinc-200 p-4 dark:border-zinc-800">
      {rejected && rated === null ? (
        <AutopilotCallout
          title="This run was rejected"
          text="Autopilot can learn from the reviewer’s note, find the step at fault and test a fix on this input."
          loading={start.isPending}
          onFix={fix}
        />
      ) : null}

      {!rejected || rated !== null ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              How was this result?
            </h2>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant={rated === 1 ? 'success' : 'secondary'}
                onClick={() => save(1)}
                disabled={rate.isPending}
                aria-pressed={rated === 1}
              >
                <ThumbsUp className="h-3.5 w-3.5" /> Good
              </Button>
              <Button
                size="sm"
                variant={rated === -1 ? 'danger' : 'secondary'}
                onClick={() => setEditing(true)}
                disabled={rate.isPending}
                aria-pressed={rated === -1}
              >
                <ThumbsDown className="h-3.5 w-3.5" /> Needs work
              </Button>
            </div>
          </div>

          {showForm ? (
            <div className="mt-3 space-y-2">
              <Textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="What was wrong? e.g. “Too long and full of jargon”, “Missed the GDPR risk”"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditing(false)}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={!comment.trim()}
                  loading={rate.isPending}
                  onClick={() => save(-1, comment.trim())}
                >
                  Save feedback
                </Button>
              </div>
            </div>
          ) : null}

          {rated === -1 && execution.feedback && !editing ? (
            <div className="mt-3 space-y-3">
              <blockquote className="border-l-2 border-zinc-300 pl-3 text-sm italic text-zinc-600 dark:border-zinc-600 dark:text-zinc-400">
                {execution.feedback}
              </blockquote>
              <AutopilotCallout
                title="Let Autopilot fix this"
                text="It finds the step responsible, rewrites its instructions, and proves the fix by re-running this input before you approve anything."
                loading={start.isPending}
                onFix={fix}
              />
            </div>
          ) : null}

          {rated === 1 ? (
            <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
              Marked as a good result.
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

function AutopilotCallout({
  title,
  text,
  loading,
  onFix,
}: {
  title: string;
  text: string;
  loading: boolean;
  onFix: () => void;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-violet-200 p-4 dark:border-violet-500/30',
        'bg-gradient-to-br from-violet-50 to-brand-50 dark:from-violet-500/10 dark:to-brand-500/10',
      )}
    >
      <div className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
          <Wand2 className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {title}
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            {text}
          </p>
          <Button
            size="sm"
            className="mt-3 bg-violet-600 text-white hover:bg-violet-700 dark:bg-violet-500 dark:text-white dark:hover:bg-violet-400"
            variant="primary"
            loading={loading}
            onClick={onFix}
          >
            <Wand2 className="h-3.5 w-3.5" /> Fix with Autopilot
          </Button>
        </div>
      </div>
    </div>
  );
}
