import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api, type ExecutionQuery } from '@/api/endpoints';
import type { ExecutionDetail } from '@/api/types';

export const executionKeys = {
  all: ['executions'] as const,
  list: (query: ExecutionQuery) => ['executions', 'list', query] as const,
  detail: (id: number) => ['executions', 'detail', id] as const,
};

export function useExecutions(
  query: ExecutionQuery = {},
  { live = false }: { live?: boolean } = {},
) {
  return useQuery({
    queryKey: executionKeys.list(query),
    queryFn: () => api.executions.list(query),
    placeholderData: keepPreviousData,
    // Lists refresh in the background so statuses don't go stale.
    refetchInterval: live ? 5000 : false,
  });
}

export function useExecution(id: number) {
  return useQuery({
    queryKey: executionKeys.detail(id),
    queryFn: () => api.executions.get(id),
  });
}

export function useAnalytics(days: 7 | 30 | 90) {
  return useQuery({
    queryKey: ['analytics', days],
    queryFn: () => api.analytics.get(days),
    placeholderData: keepPreviousData,
    refetchInterval: 15_000,
  });
}

function useExecutionMutation<TArgs>(
  id: number,
  mutationFn: (args: TArgs) => Promise<ExecutionDetail>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (execution) => {
      queryClient.setQueryData(executionKeys.detail(id), execution);
      void queryClient.invalidateQueries({ queryKey: ['executions', 'list'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useStartExecution() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      workflowId,
      input,
    }: {
      workflowId: number;
      input: string;
    }) => api.executions.start(workflowId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: executionKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
    // A run uses quota whether or not it started.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['me'] }),
  });
}

export function useCancelExecution(id: number) {
  return useExecutionMutation(id, () => api.executions.cancel(id));
}

export function useDecideApproval(id: number) {
  return useExecutionMutation(
    id,
    ({
      stepId,
      decision,
      comment,
    }: {
      stepId: string;
      decision: 'approve' | 'reject';
      comment?: string;
    }) => api.executions.decide(id, stepId, decision, comment),
  );
}
