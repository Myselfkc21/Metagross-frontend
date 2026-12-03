import {
  addEdge,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type IsValidConnection,
} from '@xyflow/react';
import { ArrowLeft, Bot, Hand, LayoutGrid, Play, Save } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useBlocker, useLocation, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import type { Workflow } from '@/api/types';
import { NotFoundPage } from '@/app/route-error';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Kbd } from '@/components/ui/kbd';
import { MOD_KEY } from '@/lib/platform';
import { ErrorState, Spinner } from '@/components/ui/states';
import { ApiError } from '@/api/client';
import { useTheme } from '@/lib/theme';
import { NodeInspector, WorkflowSettings } from '../components/node-inspector';
import {
  RunWorkflowDialog,
  type RunTarget,
} from '../components/run-workflow-dialog';
import type { EditorLocationState } from '../components/create-workflow-dialog';
import { defaultEdgeOptions, nodeTypes } from '../components/canvas-config';
import {
  autoLayout,
  createsCycle,
  defaultLabel,
  findIssues,
  nextNodeId,
  NODE_HEIGHT,
  NODE_WIDTH,
  toFlow,
  toGraph,
  type StepData,
  type StepNode,
} from '../lib/graph';
import { useUpdateWorkflow, useWorkflow } from '../queries';

export function WorkflowEditorPage() {
  const id = Number(useParams().id);
  const workflow = useWorkflow(id);

  if (workflow.isPending)
    return <Spinner className="flex-1" label="Loading workflow…" />;
  if (workflow.isError) {
    if (workflow.error instanceof ApiError && workflow.error.status === 404) {
      return <NotFoundPage />;
    }
    return (
      <div className="p-8">
        <ErrorState
          error={workflow.error}
          onRetry={() => void workflow.refetch()}
        />
      </div>
    );
  }
  return (
    <ReactFlowProvider>
      {/* Remount when switching workflows so local edits don't leak across. */}
      <Editor key={workflow.data.id} workflow={workflow.data} />
    </ReactFlowProvider>
  );
}

/** Everything that gets saved, serialised for cheap dirty-checking. */
function snapshot(
  name: string,
  description: string,
  nodes: StepNode[],
  edges: Edge[],
) {
  return JSON.stringify({ name, description, graph: toGraph(nodes, edges) });
}

function Editor({ workflow }: { workflow: Workflow }) {
  const initial = useMemo(() => toFlow(workflow.graph), [workflow.graph]);
  const [nodes, setNodes, onNodesChange] = useNodesState<StepNode>(
    initial.nodes,
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);
  const [name, setName] = useState(workflow.name);
  const [description, setDescription] = useState(workflow.description ?? '');
  const [saved, setSaved] = useState(() =>
    snapshot(
      workflow.name,
      workflow.description ?? '',
      initial.nodes,
      initial.edges,
    ),
  );
  const [runTarget, setRunTarget] = useState<RunTarget | null>(null);
  const update = useUpdateWorkflow(workflow.id);
  const { screenToFlowPosition, fitView } = useReactFlow();
  // Templates and AI designs suggest an input for the first run.
  const sampleInput = (useLocation().state as EditorLocationState | null)
    ?.sampleInput;
  const { resolved: theme } = useTheme();

  const current = snapshot(name, description, nodes, edges);
  const dirty = current !== saved;
  const issues = useMemo(() => findIssues(nodes), [nodes]);
  const selected = nodes.filter((node) => node.selected);
  const selectedNode = selected.length === 1 ? selected[0] : null;

  // ---- persistence -------------------------------------------------------

  const save = useCallback(async () => {
    if (!name.trim()) {
      toast.error('Give the workflow a name before saving.');
      return false;
    }
    try {
      await update.mutateAsync({
        name: name.trim(),
        description: description.trim(),
        graph: toGraph(nodes, edges),
      });
      setSaved(current);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  }, [current, description, edges, name, nodes, update]);

  const run = async () => {
    if (issues.length) {
      toast.error(issues[0]);
      return;
    }
    if (dirty && !(await save())) return;
    setRunTarget({ id: workflow.id, name: name.trim(), input: sampleInput });
  };

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 's' && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        if (dirty) void save().then((ok) => ok && toast.success('Saved'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dirty, save]);

  // Warn before losing unsaved work: in-app navigation and tab close.
  const blocker = useBlocker(dirty);
  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  // ---- graph editing -----------------------------------------------------

  const isValidConnection: IsValidConnection = useCallback(
    (connection) =>
      !edges.some(
        (e) => e.source === connection.source && e.target === connection.target,
      ) && !createsCycle(edges, connection.source, connection.target),
    [edges],
  );

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((current) =>
        addEdge(
          { ...connection, id: `${connection.source}->${connection.target}` },
          current,
        ),
      ),
    [setEdges],
  );

  const addStep = (kind: StepData['kind']) => {
    const id = nextNodeId(
      kind,
      nodes.map((n) => n.id),
    );
    const pane = document.querySelector('.react-flow')?.getBoundingClientRect();
    const center = pane
      ? screenToFlowPosition({
          x: pane.left + pane.width / 2,
          y: pane.top + pane.height / 2,
        })
      : { x: 0, y: 0 };
    // Nudge so repeated adds don't stack exactly on top of each other.
    const nudge = (nodes.length % 5) * 24;
    const node: StepNode = {
      id,
      type: 'step',
      selected: true,
      position: {
        x: center.x - NODE_WIDTH / 2 + nudge,
        y: center.y - NODE_HEIGHT / 2 + nudge,
      },
      data: {
        kind,
        label: `${defaultLabel(kind)} ${id.split('-')[1]}`,
        prompt: '',
        model: '',
        tools: [],
      },
    };
    setNodes((current) => [
      ...current.map((n) => ({ ...n, selected: false })),
      node,
    ]);
  };

  const updateSelected = (patch: Partial<StepData>) => {
    if (!selectedNode) return;
    setNodes((current) =>
      current.map((node) =>
        node.id === selectedNode.id
          ? { ...node, data: { ...node.data, ...patch } }
          : node,
      ),
    );
  };

  const deleteSelected = () => {
    if (!selectedNode) return;
    setNodes((current) => current.filter((n) => n.id !== selectedNode.id));
    setEdges((current) =>
      current.filter(
        (e) => e.source !== selectedNode.id && e.target !== selectedNode.id,
      ),
    );
  };

  const arrange = () => {
    setNodes((current) => autoLayout(current, edges));
    window.requestAnimationFrame(
      () => void fitView({ padding: 0.2, duration: 300 }),
    );
  };

  return (
    <div className="flex min-h-[560px] flex-1 flex-col md:min-h-0">
      {/* Toolbar */}
      <header className="flex flex-wrap items-center gap-3 border-b border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-900">
        <Link to="/workflows">
          <Button size="icon" variant="ghost" aria-label="Back to workflows">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-sm font-semibold">
            {name || 'Untitled workflow'}
          </h1>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {update.isPending
              ? 'Saving…'
              : dirty
                ? 'Unsaved changes'
                : 'All changes saved'}
          </p>
        </div>
        <Button
          variant="secondary"
          onClick={() => void save().then((ok) => ok && toast.success('Saved'))}
          disabled={!dirty}
          loading={update.isPending}
          title={`Save (${MOD_KEY}+S)`}
        >
          <Save className="h-4 w-4" /> Save
          <span className="hidden lg:inline-flex lg:gap-0.5">
            <Kbd>{MOD_KEY}</Kbd>
            <Kbd>S</Kbd>
          </span>
        </Button>
        <Button variant="primary" onClick={() => void run()}>
          <Play className="h-4 w-4" /> Run
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Canvas */}
        <div className="relative min-w-0 flex-1">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            defaultEdgeOptions={defaultEdgeOptions}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            isValidConnection={isValidConnection}
            colorMode={theme}
            fitView
            fitViewOptions={{ padding: 0.25, maxZoom: 1.1 }}
            deleteKeyCode={['Backspace', 'Delete']}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1.2} />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable className="hidden lg:block" />
            <Panel position="top-left" className="flex gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => addStep('agent')}
              >
                <Bot className="h-3.5 w-3.5" /> Agent
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => addStep('approval')}
              >
                <Hand className="h-3.5 w-3.5" /> Approval
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={arrange}
                disabled={nodes.length < 2}
                title="Arrange steps left to right"
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Arrange
              </Button>
            </Panel>
            {nodes.length === 0 ? (
              <Panel position="top-center" className="!top-1/3">
                <div className="rounded-xl border border-dashed border-zinc-300 bg-white/80 px-6 py-5 text-center backdrop-blur dark:border-zinc-700 dark:bg-zinc-900/80">
                  <p className="text-sm font-medium">This workflow is empty</p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                    Add an agent to get started, then connect steps to pass
                    output along.
                  </p>
                  <Button
                    size="sm"
                    variant="primary"
                    className="mt-3"
                    onClick={() => addStep('agent')}
                  >
                    <Bot className="h-3.5 w-3.5" /> Add first agent
                  </Button>
                </div>
              </Panel>
            ) : null}
          </ReactFlow>
        </div>

        {/* Inspector */}
        <aside className="hidden w-80 shrink-0 overflow-y-auto border-l border-zinc-200 bg-white md:block dark:border-zinc-800 dark:bg-zinc-900">
          {selectedNode ? (
            <NodeInspector
              key={selectedNode.id}
              node={selectedNode}
              onChange={updateSelected}
              onDelete={deleteSelected}
            />
          ) : (
            <WorkflowSettings
              name={name}
              description={description}
              issues={issues}
              onChange={(patch) => {
                if (patch.name !== undefined) setName(patch.name);
                if (patch.description !== undefined)
                  setDescription(patch.description);
              }}
            />
          )}
        </aside>
      </div>

      <RunWorkflowDialog
        target={runTarget}
        onClose={() => setRunTarget(null)}
      />
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        title="Discard unsaved changes?"
        description="You have edits to this workflow that haven’t been saved."
        confirmLabel="Discard"
        destructive
        onConfirm={() => blocker.proceed?.()}
        onClose={() => blocker.reset?.()}
      />
    </div>
  );
}
