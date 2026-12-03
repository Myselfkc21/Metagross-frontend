import { describe, expect, it } from 'vitest';
import { diffWords } from './diff';

describe('diffWords', () => {
  it('marks appended guidance as added', () => {
    expect(diffWords('Polish it.', 'Polish it. Keep it short.')).toEqual([
      { type: 'same', text: 'Polish it.' },
      { type: 'added', text: ' Keep it short.' },
    ]);
  });

  it('marks replaced words as removed then added', () => {
    expect(diffWords('Write a long post', 'Write a short post')).toEqual([
      { type: 'same', text: 'Write a ' },
      { type: 'removed', text: 'long' },
      { type: 'added', text: 'short' },
      { type: 'same', text: ' post' },
    ]);
  });

  it('handles empty input', () => {
    expect(diffWords('', 'New')).toEqual([{ type: 'added', text: 'New' }]);
    expect(diffWords('Old', '')).toEqual([{ type: 'removed', text: 'Old' }]);
  });
});
