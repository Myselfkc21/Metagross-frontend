import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/endpoints';
import type { Improvement } from '@/api/types';
import { executionKeys } from '@/features/executions/queries';
import { workflowKeys } from '@/features/workflows/queries';

export const improvementKeys = {
  all: ['improvements'] as const,
  list: (workflowId?: number) => ['improvements', 'list', workflowId] as const,
  detail: (id: number) => ['improvements', 'detail', id] as const,
};

/** Statuses in which Autopilot is still working. */
export const WORKING = new Set(['diagnosing', 'testing', 'judging']);

export function useImprovements(workflowId?: number) {
  return useQuery({
    queryKey: improvementKeys.list(workflowId),
    queryFn: () => api.autopilot.list(workflowId),
    refetchInterval: (query) =>
      query.state.data?.some((i) => WORKING.has(i.status)) ? 3000 : false,
  });
}

/** Polls while Autopilot is working, then stops. */
export function useImprovement(id: number) {
  return useQuery({
    queryKey: improvementKeys.detail(id),
    queryFn: () => api.autopilot.get(id),
    refetchInterval: (query) =>
      query.state.data && WORKING.has(query.state.data.status) ? 1500 : false,
  });
}

export function useStartImprovement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.autopilot.create,
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: improvementKeys.all }),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['me'] }),
  });
}

/** Apply, revert or dismiss. */
export function useImprovementAction(
  id: number,
  action: 'apply' | 'revert' | 'dismiss',
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api.autopilot[action](id),
    onSuccess: (improvement: Improvement) => {
      queryClient.setQueryData(improvementKeys.detail(id), improvement);
      void queryClient.invalidateQueries({ queryKey: improvementKeys.all });
      void queryClient.invalidateQueries({
        queryKey: workflowKeys.detail(improvement.workflow_id),
      });
    },
  });
}

export function useRateExecution(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ rating, comment }: { rating: 1 | -1; comment?: string }) =>
      api.executions.feedback(id, rating, comment),
    onSuccess: (execution) =>
      queryClient.setQueryData(executionKeys.detail(id), execution),
  });
}
