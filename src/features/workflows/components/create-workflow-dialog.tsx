import {
  ArrowLeft,
  Bot,
  Check,
  Hand,
  LayoutTemplate,
  Sparkles,
  Wand2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { errorMessage } from '@/api/client';
import type { GeneratedWorkflow, WorkflowGraph } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Field, Input, Textarea } from '@/components/ui/field';
import { Spinner } from '@/components/ui/states';
import { cn } from '@/lib/cn';
import { pluralize } from '@/lib/format';
import { countKinds, kindOf } from '../lib/graph';
import {
  useCreateWorkflow,
  useGenerateWorkflow,
  useTemplates,
} from '../queries';

type Tab = 'ai' | 'template';

const EXAMPLES = [
  'Screen job applicants against the role and flag risky ones for HR review before replying',
  'Triage customer support tickets, draft replies, and have a manager approve any refund',
  'Assess a new vendor’s security and compliance risk before procurement signs off',
];

const BLANK = {
  id: 'blank',
  name: 'Blank',
  description: 'Start from an empty canvas.',
  sampleInput: '',
  graph: { nodes: [], edges: [] } as WorkflowGraph,
};

/** State passed to the editor so its first Run is pre-filled. */
export interface EditorLocationState {
  sampleInput?: string;
}

export function CreateWorkflowDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<Tab>('ai');
  const [session, setSession] = useState(0);

  const close = () => {
    onClose();
    // Reset the forms for next time.
    setSession((n) => n + 1);
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="New workflow"
      description="Describe what you need and let AI design it, or start from a template."
      size="lg"
    >
      <div
        className="mb-5 grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800"
        role="tablist"
      >
        {(
          [
            { id: 'ai', label: 'Describe it', icon: Sparkles },
            { id: 'template', label: 'Templates', icon: LayoutTemplate },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-sm font-medium transition-colors',
              tab === id
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100'
                : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200',
            )}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {tab === 'ai' ? (
        <AiTab key={`ai-${session}`} onClose={close} />
      ) : (
        <TemplateTab key={`t-${session}`} onClose={close} />
      )}
    </Dialog>
  );
}

/** Saves a workflow and opens it in the editor. */
function useCreateAndOpen(onClose: () => void) {
  const navigate = useNavigate();
  const create = useCreateWorkflow();
  const createAndOpen = (
    input: { name: string; description: string; graph: WorkflowGraph },
    sampleInput?: string,
  ) =>
    create.mutate(input, {
      onSuccess: (workflow) => {
        toast.success(`Created “${workflow.name}”`);
        onClose();
        navigate(`/workflows/${workflow.id}`, {
          state: { sampleInput } satisfies EditorLocationState,
        });
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  return { createAndOpen, isPending: create.isPending };
}

function AiTab({ onClose }: { onClose: () => void }) {
  const [description, setDescription] = useState('');
  const [draft, setDraft] = useState<GeneratedWorkflow | null>(null);
  const [name, setName] = useState('');
  const generate = useGenerateWorkflow();
  const { createAndOpen, isPending } = useCreateAndOpen(onClose);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    generate.mutate(description.trim(), {
      onSuccess: (result) => {
        setDraft(result);
        setName(result.name);
      },
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  if (generate.isPending) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-300">
          <Wand2 className="h-5 w-5 animate-pulse" />
        </div>
        <p className="mt-4 text-sm font-medium">Designing your workflow…</p>
        <p className="mt-1 max-w-xs text-xs text-zinc-500 dark:text-zinc-400">
          Choosing the agents, what can run in parallel, and where a person
          should approve.
        </p>
      </div>
    );
  }

  if (draft) {
    const { agents, approvals } = countKinds(draft.graph);
    const dependsOn = (id: string) =>
      draft.graph.edges.filter((e) => e.target === id).map((e) => e.source);
    const labels = new Map(
      draft.graph.nodes.map((n) => [n.id, n.label ?? n.id]),
    );
    return (
      <div className="space-y-4">
        <Field label="Name" htmlFor="gen-name">
          <Input
            id="gen-name"
            value={name}
            maxLength={255}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {draft.description}
        </p>
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-800">
          <p className="border-b border-zinc-200 px-3 py-2 text-xs font-medium text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            {pluralize(agents, 'agent')}
            {approvals ? ` · ${pluralize(approvals, 'approval step')}` : ''}
          </p>
          <ol className="max-h-56 divide-y divide-zinc-100 overflow-y-auto dark:divide-zinc-800">
            {draft.graph.nodes.map((node) => {
              const approval = kindOf(node) === 'approval';
              const deps = dependsOn(node.id);
              return (
                <li key={node.id} className="flex gap-3 px-3 py-2.5">
                  <span
                    className={cn(
                      'mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md',
                      approval
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
                        : 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
                    )}
                  >
                    {approval ? (
                      <Hand className="h-3.5 w-3.5" />
                    ) : (
                      <Bot className="h-3.5 w-3.5" />
                    )}
                  </span>
                  <span className="min-w-0 text-sm">
                    <span className="font-medium">{node.label}</span>
                    {deps.length ? (
                      <span className="text-xs text-zinc-400">
                        {' '}
                        ← {deps.map((d) => labels.get(d)).join(', ')}
                      </span>
                    ) : null}
                    <span className="mt-0.5 line-clamp-2 block text-xs text-zinc-500 dark:text-zinc-400">
                      {approval
                        ? 'Pauses for a person to approve or reject.'
                        : node.prompt}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="flex justify-between gap-2 pt-1">
          <Button variant="ghost" onClick={() => setDraft(null)}>
            <ArrowLeft className="h-4 w-4" /> Change description
          </Button>
          <Button
            variant="primary"
            loading={isPending}
            disabled={!name.trim()}
            onClick={() =>
              createAndOpen(
                {
                  name: name.trim(),
                  description: draft.description,
                  graph: draft.graph,
                },
                draft.sampleInput,
              )
            }
          >
            <Check className="h-4 w-4" /> Create workflow
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field
        label="What should this workflow do?"
        htmlFor="gen-description"
        hint="Mention who should approve what, and AI will add the checkpoints. Uses one of today’s runs."
      >
        <Textarea
          id="gen-description"
          rows={4}
          value={description}
          maxLength={2000}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Review incoming expense claims, check them against policy, and have a finance manager approve anything over $500"
        />
      </Field>
      <div className="flex flex-wrap gap-1.5">
        {EXAMPLES.map((example) => (
          <button
            key={example}
            type="button"
            onClick={() => setDescription(example)}
            className="rounded-full border border-zinc-200 px-2.5 py-1 text-left text-xs text-zinc-600 hover:border-brand-400 hover:text-brand-700 dark:border-zinc-700 dark:text-zinc-400 dark:hover:text-brand-300"
          >
            {example}
          </button>
        ))}
      </div>
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={description.trim().length < 10}
        >
          <Sparkles className="h-4 w-4" /> Design workflow
        </Button>
      </div>
    </form>
  );
}

function TemplateTab({ onClose }: { onClose: () => void }) {
  const templates = useTemplates();
  const all = [...(templates.data ?? []), BLANK];
  const [name, setName] = useState('');
  const [templateId, setTemplateId] = useState('research-brief');
  const { createAndOpen, isPending } = useCreateAndOpen(onClose);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const template = all.find((t) => t.id === templateId) ?? BLANK;
    createAndOpen(
      {
        name: name.trim(),
        description: template.description,
        graph: template.graph,
      },
      template.sampleInput,
    );
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <Field label="Name" htmlFor="workflow-name">
        <Input
          id="workflow-name"
          required
          maxLength={255}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Market research brief"
        />
      </Field>
      {templates.isPending ? (
        <Spinner />
      ) : (
        <div className="grid gap-2 sm:grid-cols-2">
          {all.map((template) => {
            const selected = template.id === templateId;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => setTemplateId(template.id)}
                aria-pressed={selected}
                className={cn(
                  'relative flex flex-col items-start rounded-lg border p-3 text-left transition-colors',
                  selected
                    ? 'border-brand-500 bg-brand-50/60 ring-1 ring-brand-500 dark:bg-brand-500/10'
                    : 'border-zinc-200 hover:border-zinc-300 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:border-zinc-600 dark:hover:bg-zinc-800/50',
                )}
              >
                {selected ? (
                  <Check className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-brand-600 dark:text-brand-400" />
                ) : null}
                <p className="pr-5 text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  {template.name}
                </p>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {template.description}
                </p>
                <p className="mt-auto pt-2 text-[11px] font-medium text-zinc-400">
                  {pluralize(template.graph.nodes.length, 'step')}
                </p>
              </button>
            );
          })}
        </div>
      )}
      <div className="flex justify-end gap-2 pt-1">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button
          type="submit"
          variant="primary"
          loading={isPending}
          disabled={!name.trim()}
        >
          Create workflow
        </Button>
      </div>
    </form>
  );
}
