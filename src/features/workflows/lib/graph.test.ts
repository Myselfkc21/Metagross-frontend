import { describe, expect, it } from 'vitest';
import {
  autoLayout,
  createsCycle,
  findIssues,
  kindOf,
  nextNodeId,
  toFlow,
  toGraph,
} from './graph';

const edge = (source: string, target: string) => ({ source, target });

describe('kindOf', () => {
  it('treats approval and legacy hitl types as approval steps', () => {
    expect(kindOf({ type: 'approval' })).toBe('approval');
    expect(kindOf({ type: 'HITL' })).toBe('approval');
    expect(kindOf({ type: 'researcher' })).toBe('agent');
    expect(kindOf({})).toBe('agent');
  });
});

describe('toFlow / toGraph', () => {
  it('round-trips a saved graph', () => {
    const graph = {
      nodes: [
        {
          id: 'a',
          type: 'agent',
          label: 'Planner',
          prompt: 'plan',
          model: 'gpt-4o-mini',
          tools: [],
          position: { x: 10, y: 20 },
        },
        {
          id: 'r',
          type: 'approval',
          label: 'Review',
          position: { x: 300, y: 20 },
        },
      ],
      edges: [{ id: 'a->r', source: 'a', target: 'r' }],
    };
    const { nodes, edges } = toFlow(graph);
    expect(toGraph(nodes, edges)).toEqual(graph);
  });

  it('falls back to the id as label and lays out nodes without positions', () => {
    const { nodes } = toFlow({
      nodes: [{ id: 'a' }, { id: 'b' }],
      edges: [edge('a', 'b')],
    });
    expect(nodes[0].data.label).toBe('a');
    expect(nodes[1].position.x).toBeGreaterThan(nodes[0].position.x);
  });
});

describe('createsCycle', () => {
  const edges = [edge('a', 'b'), edge('b', 'c')];

  it('detects back edges and self-loops', () => {
    expect(createsCycle(edges, 'c', 'a')).toBe(true);
    expect(createsCycle(edges, 'b', 'b')).toBe(true);
  });

  it('allows forward and parallel edges', () => {
    expect(createsCycle(edges, 'a', 'c')).toBe(false);
    expect(createsCycle(edges, 'x', 'a')).toBe(false);
  });
});

describe('autoLayout', () => {
  it('places each node one column right of its deepest parent', () => {
    const nodes = ['a', 'b', 'c', 'd'].map((id) => ({
      id,
      position: { x: 0, y: 0 },
      data: {},
    }));
    const laidOut = autoLayout(nodes, [
      edge('a', 'b'),
      edge('a', 'c'),
      edge('b', 'd'),
      edge('c', 'd'),
    ]);
    const x = Object.fromEntries(laidOut.map((n) => [n.id, n.position.x]));
    expect(x.a).toBeLessThan(x.b);
    expect(x.b).toBe(x.c);
    expect(x.d).toBeGreaterThan(x.b);
  });
});

describe('nextNodeId', () => {
  it('picks the first free number', () => {
    expect(nextNodeId('agent', ['agent-1', 'agent-2'])).toBe('agent-3');
    expect(nextNodeId('approval', ['agent-1'])).toBe('approval-1');
  });
});

describe('findIssues', () => {
  it('flags empty workflows and agents without prompts', () => {
    expect(findIssues([])).toEqual(['Add at least one step.']);
    const { nodes } = toFlow({
      nodes: [
        { id: 'a', label: 'Writer' },
        { id: 'r', type: 'approval' },
      ],
      edges: [],
    });
    expect(findIssues(nodes)).toEqual(['“Writer” needs a prompt.']);
  });
});
