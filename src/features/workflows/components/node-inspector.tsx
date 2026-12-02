import { AlertCircle, Bot, Hand, Info, Trash2 } from 'lucide-react';
import type { ToolDefinition } from '@/api/types';
import { Button } from '@/components/ui/button';
import { Field, Input, Select, Textarea } from '@/components/ui/field';
import { cn } from '@/lib/cn';
import type { StepData, StepNode } from '../lib/graph';
import { useTools } from '../queries';

/** Models offered in the picker; the backend accepts any OpenAI model id. */
const MODELS = ['gpt-4o', 'gpt-4o-mini', 'gpt-4.1', 'gpt-4.1-mini', 'o4-mini'];

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 border-b border-zinc-200 px-4 py-5 dark:border-zinc-800">
      <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
        {title}
      </h3>
      {children}
    </section>
  );
}

function KindToggle({
  value,
  onChange,
}: {
  value: StepData['kind'];
  onChange: (kind: StepData['kind']) => void;
}) {
  const options = [
    { value: 'agent', label: 'Agent', icon: Bot },
    { value: 'approval', label: 'Approval', icon: Hand },
  ] as const;
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-800">
      {options.map(({ value: option, label, icon: Icon }) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={cn(
            'flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors',
            value === option
              ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-700 dark:text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200',
          )}
        >
          <Icon className="h-3.5 w-3.5" /> {label}
        </button>
      ))}
    </div>
  );
}

function ToolPicker({
  selected,
  onChange,
}: {
  selected: ToolDefinition[];
  onChange: (tools: ToolDefinition[]) => void;
}) {
  const tools = useTools();
  const names = new Set(selected.map((t) => t.function.name));

  if (tools.isPending) {
    return <p className="text-xs text-zinc-400">Loading tools…</p>;
  }
  if (!tools.data?.length) {
    return <p className="text-xs text-zinc-400">No tools available.</p>;
  }
  return (
    <div className="space-y-1.5">
      {tools.data.map((tool) => {
        const checked = names.has(tool.function.name);
        return (
          <label
            key={tool.function.name}
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-zinc-200 p-2.5 hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-800/50"
          >
            <input
              type="checkbox"
              className="mt-0.5 accent-brand-600"
              checked={checked}
              onChange={() =>
                onChange(
                  checked
                    ? selected.filter(
                        (t) => t.function.name !== tool.function.name,
                      )
                    : [...selected, tool],
                )
              }
            />
            <span>
              <span className="block font-mono text-xs font-medium text-zinc-800 dark:text-zinc-200">
                {tool.function.name}
              </span>
              {tool.function.description ? (
                <span className="block text-xs text-zinc-500 dark:text-zinc-400">
                  {tool.function.description}
                </span>
              ) : null}
            </span>
          </label>
        );
      })}
    </div>
  );
}

export function NodeInspector({
  node,
  onChange,
  onDelete,
}: {
  node: StepNode;
  onChange: (patch: Partial<StepData>) => void;
  onDelete: () => void;
}) {
  const { data } = node;
  const isAgent = data.kind === 'agent';

  return (
    <>
      <Section title="Step">
        <KindToggle value={data.kind} onChange={(kind) => onChange({ kind })} />
        <Field label="Name" htmlFor="node-label">
          <Input
            id="node-label"
            value={data.label}
            maxLength={120}
            onChange={(e) => onChange({ label: e.target.value })}
          />
        </Field>
        <p className="font-mono text-[11px] text-zinc-400">id: {node.id}</p>
      </Section>

      {isAgent ? (
        <>
          <Section title="Behaviour">
            <Field
              label="Instructions"
              htmlFor="node-prompt"
              hint="The agent’s system prompt. It receives the run input plus the outputs of the steps connected into it."
            >
              <Textarea
                id="node-prompt"
                rows={8}
                value={data.prompt}
                onChange={(e) => onChange({ prompt: e.target.value })}
                placeholder="You are a meticulous researcher. Answer each question with sources and caveats."
              />
            </Field>
            <Field label="Model" htmlFor="node-model">
              <Select
                id="node-model"
                value={data.model}
                onChange={(e) => onChange({ model: e.target.value })}
              >
                <option value="">Default (server setting)</option>
                {[
                  ...new Set([...MODELS, ...(data.model ? [data.model] : [])]),
                ].map((model) => (
                  <option key={model} value={model}>
                    {model}
                  </option>
                ))}
              </Select>
            </Field>
          </Section>
          <Section title="Tools">
            <ToolPicker
              selected={data.tools}
              onChange={(tools) => onChange({ tools })}
            />
          </Section>
        </>
      ) : (
        <Section title="Behaviour">
          <div className="flex gap-2.5 rounded-lg bg-amber-50 p-3 text-xs leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>
              The run pauses here and shows the output of the previous steps.
              Approving passes it on (with your note, if any); rejecting cancels
              the run.
            </p>
          </div>
        </Section>
      )}

      <div className="px-4 py-5">
        <Button
          variant="danger-outline"
          className="w-full justify-center"
          onClick={onDelete}
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete step
        </Button>
      </div>
    </>
  );
}

export function WorkflowSettings({
  name,
  description,
  issues,
  onChange,
}: {
  name: string;
  description: string;
  issues: string[];
  onChange: (patch: { name?: string; description?: string }) => void;
}) {
  return (
    <>
      <Section title="Workflow">
        <Field label="Name" htmlFor="wf-name">
          <Input
            id="wf-name"
            value={name}
            maxLength={255}
            onChange={(e) => onChange({ name: e.target.value })}
          />
        </Field>
        <Field label="Description" htmlFor="wf-description">
          <Textarea
            id="wf-description"
            rows={3}
            maxLength={1000}
            value={description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="What does this workflow produce?"
          />
        </Field>
      </Section>

      <Section title="Readiness">
        {issues.length ? (
          <ul className="space-y-2">
            {issues.map((issue) => (
              <li
                key={issue}
                className="flex gap-2 text-xs text-rose-700 dark:text-rose-300"
              >
                <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" />
                {issue}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-emerald-700 dark:text-emerald-400">
            Ready to run.
          </p>
        )}
      </Section>

      <Section title="Tips">
        <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          <li>
            Drag from a step’s right handle to another step to connect them.
          </li>
          <li>Steps with no connection between them run in parallel.</li>
          <li>Select a step or connection and press Backspace to delete it.</li>
        </ul>
      </Section>
    </>
  );
}
