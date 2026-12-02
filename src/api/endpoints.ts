import { API_URL } from '@/config';
import { http, session } from './client';
import type {
  Analytics,
  AuthConfig,
  Execution,
  ExecutionDetail,
  ExecutionStatus,
  GeneratedWorkflow,
  Improvement,
  Paginated,
  Quota,
  Session,
  ToolDefinition,
  User,
  Workflow,
  WorkflowInput,
  WorkflowTemplate,
} from './types';

export interface PageQuery {
  page?: number;
  limit?: number;
}

export interface ExecutionQuery extends PageQuery {
  workflowId?: number;
  status?: ExecutionStatus;
}

/** Every call the app makes to the backend, in one place. */
export const api = {
  auth: {
    config: () => http.get<AuthConfig>('/auth/config'),
    google: (credential: string) =>
      http.post<Session>('/auth/google', { credential }),
    demo: () => http.post<Session>('/auth/demo'),
    me: () => http.get<{ user: User; quota: Quota }>('/auth/me'),
  },
  workflows: {
    list: (query: PageQuery = {}) =>
      http.get<Paginated<Workflow>>('/workflow', { ...query }),
    get: (id: number) => http.get<Workflow>(`/workflow/${id}`),
    create: (input: WorkflowInput) => http.post<Workflow>('/workflow', input),
    update: (id: number, input: Partial<WorkflowInput>) =>
      http.patch<Workflow>(`/workflow/${id}`, input),
    remove: (id: number) => http.delete<null>(`/workflow/${id}`),
    generate: (description: string) =>
      http.post<GeneratedWorkflow>('/workflow/generate', { description }),
    templates: () => http.get<WorkflowTemplate[]>('/templates'),
  },
  executions: {
    list: (query: ExecutionQuery = {}) =>
      http.get<Paginated<Execution>>('/execution', { ...query }),
    get: (id: number) => http.get<ExecutionDetail>(`/execution/${id}`),
    start: (workflowId: number, input: string) =>
      http.post<Execution>('/execution/execute', { workflowId, input }),
    cancel: (id: number) =>
      http.post<ExecutionDetail>(`/execution/${id}/cancel`),
    decide: (
      id: number,
      stepId: string,
      decision: 'approve' | 'reject',
      comment?: string,
    ) =>
      http.post<ExecutionDetail>(
        `/execution/${id}/approvals/${encodeURIComponent(stepId)}`,
        { decision, comment },
      ),
    // EventSource can't send headers, so the token goes in the query string.
    feedback: (id: number, rating: 1 | -1, comment?: string) =>
      http.post<ExecutionDetail>(`/execution/${id}/feedback`, {
        rating,
        comment,
      }),
    streamUrl: (id: number) =>
      `${API_URL}/stream/${id}?access_token=${encodeURIComponent(session.token ?? '')}`,
  },
  tools: {
    list: () => http.get<ToolDefinition[]>('/tools'),
  },
  autopilot: {
    list: (workflowId?: number) =>
      http.get<Improvement[]>('/improvements', { workflowId }),
    get: (id: number) => http.get<Improvement>(`/improvements/${id}`),
    create: (input: {
      workflowId: number;
      executionIds?: number[];
      note?: string;
    }) => http.post<Improvement>('/improvements', input),
    apply: (id: number) => http.post<Improvement>(`/improvements/${id}/apply`),
    revert: (id: number) =>
      http.post<Improvement>(`/improvements/${id}/revert`),
    dismiss: (id: number) =>
      http.post<Improvement>(`/improvements/${id}/dismiss`),
  },
  analytics: {
    get: (days: 7 | 30 | 90) => http.get<Analytics>('/analytics', { days }),
  },
};
