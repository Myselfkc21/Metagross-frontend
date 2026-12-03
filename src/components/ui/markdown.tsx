import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '@/lib/cn';

/** Renders agent output. Raw HTML in the markdown is not rendered. */
export function Markdown({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'prose prose-sm prose-zinc max-w-none break-words dark:prose-invert',
        'prose-headings:font-semibold prose-h1:text-lg prose-h2:text-base prose-h3:text-sm',
        'prose-pre:bg-zinc-900 prose-pre:text-zinc-100',
        'prose-table:text-xs prose-th:px-2 prose-td:px-2',
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{children}</ReactMarkdown>
    </div>
  );
}
