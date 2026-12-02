import type { Edge, Node } from '@xyflow/react';
import type {
  NodeKind,
  StepStatus,
  ToolDefinition,
  WorkflowGraph,
  WorkflowNode,
} from '@/api/types';

/** Data carried by each node on the React Flow canvas. */
export interface StepData extends Record<string, unknown> {
  kind: NodeKind;
  label: string;
  prompt: string;
  model: string;
  tools: ToolDefinition[];
  /** Set on the execution view only. */
  status?: StepStatus;
}

export type StepNode = Node<StepData, 'step'>;

export const NODE_WIDTH = 240;
export const NODE_HEIGHT = 112;

/** Approval steps; `"hitl"` comes from workflows saved by older versions. */
export function kindOf(node: Pick<WorkflowNode, 'type'>): NodeKind {
  const type = node.type?.toLowerCase();
  return type === 'approval' || type === 'hitl' ? 'approval' : 'agent';
}

export function defaultLabel(kind: NodeKind) {
  return kind === 'approval' ? 'Approval' : 'Agent';
}

/** Saved graph → canvas nodes and edges. Missing positions are laid out. */
export function toFlow(graph: WorkflowGraph | null | undefined): {
  nodes: StepNode[];
  edges: Edge[];
} {
  const apiNodes = graph?.nodes ?? [];
  const apiEdges = graph?.edges ?? [];

  const nodes: StepNode[] = apiNodes.map((node) => {
    const kind = kindOf(node);
    return {
      id: node.id,
      type: 'step',
      position: node.position ?? { x: 0, y: 0 },
      data: {
        kind,
        label: node.label?.trim() || node.id,
        prompt: node.prompt ?? '',
        model: node.model ?? '',
        tools: node.tools ?? [],
      },
    };
  });
  const edges = apiEdges.map((edge) => ({
    id: edge.id ?? `${edge.source}->${edge.target}`,
    source: edge.source,
    target: edge.target,
  }));

  const missingPositions = apiNodes.some((node) => !node.position);
  return { nodes: missingPositions ? autoLayout(nodes, edges) : nodes, edges };
}

/** Canvas → graph to save. Only fields the backend understands are sent. */
export function toGraph(nodes: StepNode[], edges: Edge[]): WorkflowGraph {
  return {
    nodes: nodes.map(({ id, position, data }) => ({
      id,
      type: data.kind,
      label: data.label.trim() || undefined,
      ...(data.kind === 'agent'
        ? {
            prompt: data.prompt,
            model: data.model || undefined,
            tools: data.tools,
          }
        : {}),
      position: { x: Math.round(position.x), y: Math.round(position.y) },
    })),
    edges: edges.map(({ id, source, target }) => ({ id, source, target })),
  };
}

/** A node id not used yet: `agent-1`, `agent-2`, … */
export function nextNodeId(kind: NodeKind, existing: Iterable<string>): string {
  const taken = new Set(existing);
  let n = 1;
  while (taken.has(`${kind}-${n}`)) n++;
  return `${kind}-${n}`;
}

/** Would adding `source → target` create a cycle (or a self-loop)? */
export function createsCycle(
  edges: Pick<Edge, 'source' | 'target'>[],
  source: string,
  target: string,
): boolean {
  if (source === target) return true;
  const outgoing = new Map<string, string[]>();
  for (const edge of edges) {
    outgoing.set(edge.source, [
      ...(outgoing.get(edge.source) ?? []),
      edge.target,
    ]);
  }
  // A cycle appears iff `source` is already reachable from `target`.
  const stack = [target];
  const seen = new Set<string>();
  while (stack.length) {
    const current = stack.pop()!;
    if (current === source) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    stack.push(...(outgoing.get(current) ?? []));
  }
  return false;
}

/**
 * Layered left-to-right layout: each node's column is the length of the
 * longest path leading to it, and nodes in a column are centred vertically.
 */
export function autoLayout<T extends Node>(
  nodes: T[],
  edges: Pick<Edge, 'source' | 'target'>[],
): T[] {
  const parents = new Map<string, string[]>(nodes.map((n) => [n.id, []]));
  for (const edge of edges) parents.get(edge.target)?.push(edge.source);

  const depth = new Map<string, number>();
  const depthOf = (id: string, visiting = new Set<string>()): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    if (visiting.has(id)) return 0; // defensive: cycles shouldn't exist
    visiting.add(id);
    const value = Math.max(
      0,
      ...(parents.get(id) ?? []).map((p) => depthOf(p, visiting) + 1),
    );
    depth.set(id, value);
    return value;
  };

  const columns = new Map<number, T[]>();
  for (const node of nodes) {
    const d = depthOf(node.id);
    columns.set(d, [...(columns.get(d) ?? []), node]);
  }

  const GAP_X = NODE_WIDTH + 80;
  const GAP_Y = NODE_HEIGHT + 32;
  const tallest = Math.max(0, ...[...columns.values()].map((c) => c.length));

  return nodes.map((node) => {
    const d = depth.get(node.id) ?? 0;
    const column = columns.get(d)!;
    const row = column.indexOf(node);
    const offset = ((tallest - column.length) * GAP_Y) / 2;
    return { ...node, position: { x: d * GAP_X, y: offset + row * GAP_Y } };
  });
}

/** Problems that would stop the workflow from running. */
export function findIssues(nodes: StepNode[]): string[] {
  const issues: string[] = [];
  if (nodes.length === 0) issues.push('Add at least one step.');
  for (const node of nodes) {
    if (node.data.kind === 'agent' && !node.data.prompt.trim()) {
      issues.push(`“${node.data.label}” needs a prompt.`);
    }
  }
  return issues;
}

/** Counts by kind, for summaries like "3 agents · 1 approval". */
export function countKinds(graph: WorkflowGraph | null | undefined) {
  let agents = 0;
  let approvals = 0;
  for (const node of graph?.nodes ?? []) {
    if (kindOf(node) === 'approval') approvals++;
    else agents++;
  }
  return { agents, approvals };
}
