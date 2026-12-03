import { Plus, Workflow as WorkflowIcon } from 'lucide-react';
import { useState } from 'react';
import type { Workflow } from '@/api/types';
import { PageContainer } from '@/app/layout/app-shell';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/states';
import { CreateWorkflowDialog } from '../components/create-workflow-dialog';
import { DeleteWorkflowDialog } from '../components/delete-workflow-dialog';
import {
  RunWorkflowDialog,
  type RunTarget,
} from '../components/run-workflow-dialog';
import { WorkflowCard } from '../components/workflow-card';
import { useWorkflows } from '../queries';

export function WorkflowsPage() {
  const [page, setPage] = useState(1);
  const workflows = useWorkflows({ page, limit: 12 });
  const [creating, setCreating] = useState(false);
  const [runTarget, setRunTarget] = useState<RunTarget | null>(null);
  const [deleting, setDeleting] = useState<Workflow | null>(null);

  const items = workflows.data?.items ?? [];

  return (
    <PageContainer>
      <PageHeader
        title="Workflows"
        description="Graphs of agents and approval steps that run together."
        actions={
          <Button variant="primary" onClick={() => setCreating(true)}>
            <Plus className="h-4 w-4" /> New workflow
          </Button>
        }
      />

      {workflows.isPending ? (
        <Spinner label="Loading workflows…" />
      ) : workflows.isError ? (
        <ErrorState
          error={workflows.error}
          onRetry={() => void workflows.refetch()}
        />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={WorkflowIcon}
            title="No workflows yet"
            description="Create one from a template to see agents run in parallel and hand off to each other."
            action={
              <Button variant="primary" onClick={() => setCreating(true)}>
                <Plus className="h-4 w-4" /> New workflow
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((workflow) => (
              <WorkflowCard
                key={workflow.id}
                workflow={workflow}
                onRun={() => setRunTarget(workflow)}
                onDelete={() => setDeleting(workflow)}
              />
            ))}
          </div>
          <Pagination
            pagination={workflows.data?.pagination}
            onPageChange={setPage}
          />
        </>
      )}

      <CreateWorkflowDialog
        open={creating}
        onClose={() => setCreating(false)}
      />
      <RunWorkflowDialog
        target={runTarget}
        onClose={() => setRunTarget(null)}
      />
      <DeleteWorkflowDialog
        workflow={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={() => {
          // Step back if we just emptied the last page.
          if (items.length === 1 && page > 1) setPage(page - 1);
        }}
      />
    </PageContainer>
  );
}
