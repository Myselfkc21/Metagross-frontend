import { Activity } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import type { ExecutionStatus } from '@/api/types';
import { PageContainer } from '@/app/layout/app-shell';
import { Card } from '@/components/ui/card';
import { Select } from '@/components/ui/field';
import { PageHeader } from '@/components/ui/page-header';
import { Pagination } from '@/components/ui/pagination';
import { EmptyState, ErrorState, Spinner } from '@/components/ui/states';
import { useWorkflows } from '@/features/workflows/queries';
import { ExecutionsTable } from '../components/executions-table';
import { useExecutions } from '../queries';
import { EXECUTION_STATUS } from '../status';

export function ExecutionsPage() {
  // Filters live in the URL so they survive reloads and can be shared.
  const [params, setParams] = useSearchParams();
  const page = Number(params.get('page') ?? 1);
  const status = (params.get('status') ?? '') as ExecutionStatus | '';
  const workflowId = Number(params.get('workflow')) || undefined;

  const executions = useExecutions(
    { page, limit: 15, status: status || undefined, workflowId },
    { live: true },
  );
  const workflows = useWorkflows({ limit: 100 });

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };

  const filtered = !!status || !!workflowId;
  const items = executions.data?.items ?? [];

  return (
    <PageContainer>
      <PageHeader
        title="Executions"
        description="Every run of every workflow, newest first."
        actions={
          <>
            <Select
              aria-label="Filter by workflow"
              className="w-48"
              value={workflowId ?? ''}
              onChange={(e) => setFilter('workflow', e.target.value)}
            >
              <option value="">All workflows</option>
              {workflows.data?.items.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by status"
              className="w-44"
              value={status}
              onChange={(e) => setFilter('status', e.target.value)}
            >
              <option value="">All statuses</option>
              {Object.entries(EXECUTION_STATUS).map(([value, meta]) => (
                <option key={value} value={value}>
                  {meta.label}
                </option>
              ))}
            </Select>
          </>
        }
      />

      <Card>
        {executions.isPending ? (
          <Spinner label="Loading executions…" />
        ) : executions.isError ? (
          <ErrorState
            className="m-4"
            error={executions.error}
            onRetry={() => void executions.refetch()}
          />
        ) : items.length === 0 ? (
          <EmptyState
            icon={Activity}
            title={filtered ? 'No matching executions' : 'No executions yet'}
            description={
              filtered
                ? 'Try a different workflow or status.'
                : 'Run a workflow and it will show up here.'
            }
          />
        ) : (
          <ExecutionsTable executions={items} />
        )}
      </Card>
      <Pagination
        pagination={executions.data?.pagination}
        onPageChange={(p) => setFilter('page', String(p))}
      />
    </PageContainer>
  );
}
