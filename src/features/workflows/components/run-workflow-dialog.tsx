import { Play } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Textarea } from '@/components/ui/field';
import { Kbd } from '@/components/ui/kbd';
import { MOD_KEY } from '@/lib/platform';
import { useStartExecution } from '@/features/executions/queries';

export interface RunTarget {
  id: number;
  name: string;
  /** Pre-fills the input, e.g. when re-running an execution. */
  input?: string;
}

/** Asks for the run input, starts the execution, and opens it. */
export function RunWorkflowDialog({
  target,
  onClose,
}: {
  target: RunTarget | null;
  onClose: () => void;
}) {
  return (
    <Dialog
      open={!!target}
      onClose={onClose}
      title={`Run “${target?.name ?? ''}”`}
      description="Every first step receives this input. Later steps also receive the output of the steps before them."
    >
      {target ? (
        // Keyed so the form resets each time the dialog opens for a target.
        <RunForm
          key={`${target.id}:${target.input ?? ''}`}
          target={target}
          onClose={onClose}
        />
      ) : null}
    </Dialog>
  );
}

function RunForm({
  target,
  onClose,
}: {
  target: RunTarget;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const start = useStartExecution();
  const [input, setInput] = useState(target.input ?? '');

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!input.trim()) return;
    start.mutate(
      { workflowId: target.id, input: input.trim() },
      {
        onSuccess: (execution) => {
          toast.success('Execution started');
          onClose();
          navigate(`/executions/${execution.id}`);
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submit();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field
        label="Input"
        htmlFor="run-input"
        hint={
          <span className="inline-flex items-center gap-1">
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>Enter</Kbd> to run
          </span>
        }
      >
        <Textarea
          id="run-input"
          rows={6}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="e.g. A 3-day itinerary for Tokyo in April, on a mid-range budget"
        />
      </Field>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={start.isPending}
          disabled={!input.trim()}
        >
          <Play className="h-3.5 w-3.5" /> Run
        </Button>
      </div>
    </form>
  );
}
