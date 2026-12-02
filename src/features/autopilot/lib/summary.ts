import type { CaseResult } from '@/api/types';

/** Totals across an improvement's test replays. */
export function summarize(results: CaseResult[]) {
  const judged = results.filter(
    (r) => r.verdict && r.verdict !== 'error' && r.scoreBefore != null,
  );
  const mean = (values: number[]) =>
    values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  const costs = (key: 'costBefore' | 'costAfter') => {
    const values = judged
      .map((r) => r[key])
      .filter((v): v is number => v != null);
    return values.length === judged.length ? mean(values) : null;
  };

  return {
    judged: judged.length,
    improved: judged.filter((r) => r.verdict === 'improved').length,
    worse: judged.filter((r) => r.verdict === 'worse').length,
    avgBefore: mean(judged.map((r) => r.scoreBefore!)),
    avgAfter: mean(judged.map((r) => r.scoreAfter!)),
    costBefore: costs('costBefore'),
    costAfter: costs('costAfter'),
  };
}
