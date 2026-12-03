import type { ExecutionStatus, StepStatus } from '@/api/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import {
  EXECUTION_STATUS,
  FALLBACK_STATUS,
  STEP_STATUS,
  type StatusMeta,
} from './status';

export function StatusIcon({
  meta,
  className,
}: {
  meta: StatusMeta;
  className?: string;
}) {
  const Icon = meta.icon;
  return (
    <Icon
      className={cn('h-3.5 w-3.5', meta.spin && 'animate-spin', className)}
    />
  );
}

export function ExecutionStatusBadge({ status }: { status: ExecutionStatus }) {
  const meta = EXECUTION_STATUS[status] ?? {
    ...FALLBACK_STATUS,
    label: status,
  };
  return (
    <Badge
      tone={meta.tone}
      icon={<StatusIcon meta={meta} className="h-3 w-3" />}
    >
      {meta.label}
    </Badge>
  );
}

export function StepStatusBadge({ status }: { status: StepStatus }) {
  const meta = STEP_STATUS[status] ?? { ...FALLBACK_STATUS, label: status };
  return (
    <Badge
      tone={meta.tone}
      icon={<StatusIcon meta={meta} className="h-3 w-3" />}
    >
      {meta.label}
    </Badge>
  );
}
