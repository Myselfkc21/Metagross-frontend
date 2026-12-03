import { Check, Hand, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import type { Step } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/field';
import { Markdown } from '@/components/ui/markdown';
import { useDecideApproval } from '../queries';

/** Review card for a step waiting on a human decision. */
export function ApprovalPanel({
  executionId,
  step,
  label,
}: {
  executionId: number;
  step: Step;
  label: string;
}) {
  const decide = useDecideApproval(executionId);
  const [comment, setComment] = useState('');
  const [pending, setPending] = useState<'approve' | 'reject' | null>(null);

  const submit = (decision: 'approve' | 'reject') => {
    setPending(decision);
    decide.mutate(
      { stepId: step.agent_id, decision, comment: comment.trim() || undefined },
      {
        onSuccess: () =>
          toast.success(
            decision === 'approve'
              ? 'Approved, resuming run'
              : 'Rejected, run cancelled',
          ),
        onError: (error) => toast.error(errorMessage(error)),
        onSettled: () => setPending(null),
      },
    );
  };

  return (
    <div className="animate-fade-in overflow-hidden rounded-xl border border-amber-300 bg-amber-50/60 dark:border-amber-500/30 dark:bg-amber-500/5">
      <div className="flex items-center gap-3 border-b border-amber-200 px-4 py-3 dark:border-amber-500/20">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          <Hand className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
            {label} needs your approval
          </p>
          <p className="text-xs text-amber-800/80 dark:text-amber-300/80">
            The run is paused. Review the content below.
          </p>
        </div>
      </div>
      <div className="max-h-72 overflow-y-auto bg-white px-4 py-3 dark:bg-zinc-900">
        {step.output ? (
          <Markdown>{step.output}</Markdown>
        ) : (
          <p className="text-sm text-zinc-500">Nothing to review.</p>
        )}
      </div>
      <div className="space-y-3 border-t border-amber-200 px-4 py-3 dark:border-amber-500/20">
        <Textarea
          rows={2}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Optional note. Passed to the next step on approval."
          className="min-h-0 bg-white dark:bg-zinc-950"
        />
        <div className="flex gap-2">
          <Button
            variant="success"
            className="flex-1 justify-center"
            onClick={() => submit('approve')}
            loading={pending === 'approve'}
            disabled={!!pending}
          >
            <Check className="h-4 w-4" /> Approve
          </Button>
          <Button
            variant="danger-outline"
            className="flex-1 justify-center"
            onClick={() => submit('reject')}
            loading={pending === 'reject'}
            disabled={!!pending}
          >
            <X className="h-4 w-4" /> Reject
          </Button>
        </div>
      </div>
    </div>
  );
}
