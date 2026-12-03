import type { ImprovementStatus } from '@/api/types';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';
import { WORKING } from '../queries';
import { IMPROVEMENT_STATUS, WORKING_ICON } from '../status';

export function ImprovementBadge({ status }: { status: ImprovementStatus }) {
  const meta = IMPROVEMENT_STATUS[status];
  const working = WORKING.has(status);
  const Icon = working ? WORKING_ICON : meta.icon;
  return (
    <Badge
      tone={meta.tone}
      icon={<Icon className={cn('h-3 w-3', working && 'animate-spin')} />}
    >
      {meta.label}
    </Badge>
  );
}
