import type { Execution } from '@/api/types';

/** True when the run was stopped by someone rejecting an approval step. */
export function wasRejected(execution: Pick<Execution, 'error'>) {
  return !!execution.error?.startsWith('Rejected at approval step');
}
