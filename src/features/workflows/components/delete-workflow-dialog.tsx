import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import type { Workflow } from '@/api/types';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useDeleteWorkflow } from '../queries';

export function DeleteWorkflowDialog({
  workflow,
  onClose,
  onDeleted,
}: {
  workflow: Pick<Workflow, 'id' | 'name'> | null;
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const remove = useDeleteWorkflow();
  return (
    <ConfirmDialog
      open={!!workflow}
      title="Delete workflow?"
      description={
        <>
          “{workflow?.name}” and its execution history will be permanently
          deleted.
        </>
      }
      confirmLabel="Delete"
      destructive
      loading={remove.isPending}
      onClose={onClose}
      onConfirm={() =>
        workflow &&
        remove.mutate(workflow.id, {
          onSuccess: () => {
            toast.success(`Deleted “${workflow.name}”`);
            onClose();
            onDeleted?.();
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }
    />
  );
}
