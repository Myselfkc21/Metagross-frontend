import {
  Ban,
  CheckCircle2,
  FlaskConical,
  Gavel,
  Loader2,
  Search,
  Sparkles,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import type { ImprovementStatus } from '@/api/types';
import type { Tone } from '@/components/ui/badge';

export const IMPROVEMENT_STATUS: Record<
  ImprovementStatus,
  { label: string; tone: Tone; icon: LucideIcon; spin?: boolean }
> = {
  diagnosing: { label: 'Diagnosing', tone: 'info', icon: Search },
  testing: { label: 'Testing fix', tone: 'info', icon: FlaskConical },
  judging: { label: 'Judging', tone: 'info', icon: Gavel },
  ready: { label: 'Ready to review', tone: 'warning', icon: Sparkles },
  applied: { label: 'Applied', tone: 'success', icon: CheckCircle2 },
  dismissed: { label: 'Dismissed', tone: 'muted', icon: Ban },
  failed: { label: 'Couldn’t fix', tone: 'danger', icon: XCircle },
};

export const WORKING_ICON = Loader2;
