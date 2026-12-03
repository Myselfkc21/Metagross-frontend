import {
  Ban,
  CheckCircle2,
  CircleDashed,
  CircleSlash,
  Clock,
  Hand,
  Loader2,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { ExecutionStatus, StepStatus } from '@/api/types';
import type { Tone } from '@/components/ui/badge';

export interface StatusMeta {
  label: string;
  tone: Tone;
  icon: LucideIcon;
  spin?: boolean;
}

export const EXECUTION_STATUS: Record<ExecutionStatus, StatusMeta> = {
  pending: { label: 'Pending', tone: 'neutral', icon: Clock },
  running: { label: 'Running', tone: 'info', icon: Loader2, spin: true },
  awaiting_approval: { label: 'Needs approval', tone: 'warning', icon: Hand },
  completed: { label: 'Completed', tone: 'success', icon: CheckCircle2 },
  failed: { label: 'Failed', tone: 'danger', icon: XCircle },
  cancelled: { label: 'Cancelled', tone: 'muted', icon: Ban },
};

export const STEP_STATUS: Record<StepStatus, StatusMeta> = {
  queued: { label: 'Queued', tone: 'neutral', icon: CircleDashed },
  running: { label: 'Running', tone: 'info', icon: Loader2, spin: true },
  awaiting_approval: { label: 'Needs approval', tone: 'warning', icon: Hand },
  completed: { label: 'Completed', tone: 'success', icon: CheckCircle2 },
  failed: { label: 'Failed', tone: 'danger', icon: XCircle },
  rejected: { label: 'Rejected', tone: 'danger', icon: XCircle },
  skipped: { label: 'Skipped', tone: 'muted', icon: CircleSlash },
};

export const FALLBACK_STATUS: StatusMeta = {
  label: 'Unknown',
  tone: 'neutral',
  icon: CircleDashed,
};

export const ACTIVE_STATUSES: ReadonlySet<ExecutionStatus> = new Set([
  'pending',
  'running',
  'awaiting_approval',
]);

export function isActive(status: ExecutionStatus | undefined) {
  return !!status && ACTIVE_STATUSES.has(status);
}
