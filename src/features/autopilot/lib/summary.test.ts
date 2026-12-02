import { describe, expect, it } from 'vitest';
import { summarize } from './summary';

describe('summarize', () => {
  it('averages judged replays and ignores ones that could not run', () => {
    const s = summarize([
      {
        executionId: 1,
        trialExecutionId: 11,
        verdict: 'improved',
        scoreBefore: 4,
        scoreAfter: 8,
        costBefore: 0.01,
        costAfter: 0.012,
      },
      {
        executionId: 2,
        trialExecutionId: 12,
        verdict: 'same',
        scoreBefore: 6,
        scoreAfter: 7,
        costBefore: 0.03,
        costAfter: 0.028,
      },
      { executionId: 3, trialExecutionId: 0, verdict: 'error' },
    ]);
    expect(s).toMatchObject({
      judged: 2,
      improved: 1,
      worse: 0,
      avgBefore: 5,
      avgAfter: 7.5,
    });
    expect(s.costBefore).toBeCloseTo(0.02);
    expect(s.costAfter).toBeCloseTo(0.02);
  });

  it('reports nothing before any replay is judged', () => {
    expect(summarize([{ executionId: 1, trialExecutionId: 11 }])).toMatchObject(
      {
        judged: 0,
        avgBefore: null,
        costBefore: null,
      },
    );
  });
});
