/**
 * Types for the Metagross API. They mirror the backend's DTOs and entities;
 * see the API docs at `<API_URL>/api`.
 */

export type ExecutionStatus =
  | 'pending'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type StepStatus =
  | 'queued'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'rejected'
  | 'skipped';

export type NodeKind = 'agent' | 'approval';

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description?: string;
    parameters?: Record<string, unknown>;
  };
}

export interface WorkflowNode {
  id: string;
  /** `"agent"` (default) or `"approval"`. Older workflows may use other values. */
  type?: string;
  label?: string;
  prompt?: string;
  model?: string;
  tools?: ToolDefinition[];
  position?: { x: number; y: number };
}

export interface WorkflowEdge {
  id?: string;
  source: string;
  target: string;
}

export interface WorkflowGraph {
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface Workflow {
  id: number;
  name: string;
  description: string | null;
  graph: WorkflowGraph;
  created_at: string;
  updated_at: string;
}

export interface WorkflowInput {
  name: string;
  description?: string;
  graph?: WorkflowGraph;
}

/** Tokens and estimated cost; cost is null when the model's price is unknown. */
export interface Usage {
  prompt_tokens: number;
  completion_tokens: number;
  cost_usd: number | null;
}

export interface Step extends Usage {
  id: number;
  execution_id: number;
  agent_id: string;
  kind: 'agent' | 'approval';
  status: StepStatus;
  model: string | null;
  output: string | null;
  start_time: string | null;
  end_time: string | null;
}

export interface Execution extends Usage {
  id: number;
  workflow_id: number;
  kind: 'run' | 'trial';
  improvement_id: number | null;
  input: string;
  /** The graph this run executed; null for runs from before snapshots. */
  graph: WorkflowGraph | null;
  status: ExecutionStatus;
  error: string | null;
  rating: 1 | -1 | null;
  feedback: string | null;
  start_time: string | null;
  end_time: string | null;
  created_at: string;
  workflow?: Pick<Workflow, 'id' | 'name'> & Partial<Workflow>;
}

export interface ExecutionDetail extends Execution {
  agents: Step[];
}

export interface Paginated<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface Analytics {
  range: { from: string; to: string; days: number };
  totals: {
    workflows: number;
    runs: number;
    byStatus: Record<ExecutionStatus, number>;
    successRate: number | null;
    avgDurationSeconds: number | null;
    promptTokens: number;
    completionTokens: number;
    costUsd: number;
    avgCostPerRunUsd: number | null;
  };
  daily: Array<{
    date: string;
    runs: number;
    completed: number;
    failed: number;
    costUsd: number;
    tokens: number;
  }>;
  byWorkflow: Array<{
    workflowId: number;
    name: string;
    runs: number;
    successRate: number | null;
    costUsd: number;
    avgCostUsd: number | null;
    avgDurationSeconds: number | null;
  }>;
  byModel: Array<{
    model: string;
    steps: number;
    promptTokens: number;
    completionTokens: number;
    costUsd: number;
  }>;
  approvals: {
    pending: number;
    approved: number;
    rejected: number;
    approvalRate: number | null;
    avgWaitSeconds: number | null;
  };
}

export interface User {
  id: number;
  email: string;
  name: string;
  avatarUrl: string | null;
  isDemo: boolean;
}

export interface Quota {
  used: number;
  limit: number;
  resetsAt: string;
}

export interface AuthConfig {
  googleClientId: string | null;
  demoEnabled: boolean;
}

export interface Session {
  accessToken: string;
  user: User;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  sampleInput: string;
  graph: WorkflowGraph;
}

/** A design from the AI generator; not saved until created. */
export interface GeneratedWorkflow {
  name: string;
  description: string;
  sampleInput: string;
  graph: WorkflowGraph;
}

/** Messages on `GET /stream/:executionId`. */
export type StreamEvent =
  | { type: 'snapshot'; execution: ExecutionDetail }
  | {
      type: 'agent';
      executionId: number;
      agentId: string;
      status: StepStatus;
      output?: string;
      usage?: {
        model: string;
        promptTokens: number;
        completionTokens: number;
        costUsd: number | null;
      };
    }
  | {
      type: 'execution';
      executionId: number;
      status: ExecutionStatus;
      error?: string;
    };

export type ImprovementStatus =
  | 'diagnosing'
  | 'testing'
  | 'judging'
  | 'ready'
  | 'applied'
  | 'dismissed'
  | 'failed';

export interface PromptChange {
  nodeId: string;
  label: string;
  before: string;
  after: string;
  rationale: string;
}

export interface ImprovementCase {
  executionId: number;
  input: string;
  feedback: string;
}

export interface CaseResult {
  executionId: number;
  trialExecutionId: number;
  verdict?: 'improved' | 'worse' | 'same' | 'error';
  scoreBefore?: number;
  scoreAfter?: number;
  reasoning?: string;
  costBefore?: number | null;
  costAfter?: number | null;
}

/** An Autopilot attempt to fix a workflow from feedback. */
export interface Improvement {
  id: number;
  workflow_id: number;
  status: ImprovementStatus;
  root_cause: string | null;
  summary: string | null;
  changes: PromptChange[] | null;
  cases: ImprovementCase[];
  results: CaseResult[] | null;
  error: string | null;
  applied_at: string | null;
  created_at: string;
  updated_at: string;
  workflow?: { id: number; name: string };
}
