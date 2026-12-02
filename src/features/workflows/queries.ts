import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { api, type PageQuery } from '@/api/endpoints';
import type { WorkflowInput } from '@/api/types';

export const workflowKeys = {
  all: ['workflows'] as const,
  list: (query: PageQuery) => ['workflows', 'list', query] as const,
  detail: (id: number) => ['workflows', 'detail', id] as const,
};

export function useWorkflows(query: PageQuery = {}) {
  return useQuery({
    queryKey: workflowKeys.list(query),
    queryFn: () => api.workflows.list(query),
    placeholderData: keepPreviousData,
  });
}

export function useWorkflow(id: number) {
  return useQuery({
    queryKey: workflowKeys.detail(id),
    queryFn: () => api.workflows.get(id),
  });
}

export function useTools() {
  return useQuery({
    queryKey: ['tools'],
    queryFn: api.tools.list,
    staleTime: Infinity,
  });
}

export function useTemplates() {
  return useQuery({
    queryKey: ['templates'],
    queryFn: api.workflows.templates,
    staleTime: Infinity,
  });
}

export function useGenerateWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (description: string) => api.workflows.generate(description),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: ['me'] }),
  });
}

export function useCreateWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: WorkflowInput) => api.workflows.create(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workflowKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}

export function useUpdateWorkflow(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Partial<WorkflowInput>) =>
      api.workflows.update(id, input),
    onSuccess: (workflow) => {
      queryClient.setQueryData(workflowKeys.detail(id), workflow);
      void queryClient.invalidateQueries({
        queryKey: ['workflows', 'list'],
      });
    },
  });
}

export function useDeleteWorkflow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => api.workflows.remove(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: workflowKeys.all });
      void queryClient.invalidateQueries({ queryKey: ['executions'] });
      void queryClient.invalidateQueries({ queryKey: ['analytics'] });
    },
  });
}
