import { describe, expect, it } from 'vitest';
import { compactNumber, duration, elapsed, percent, usd } from './format';

describe('duration', () => {
  it('formats across scales', () => {
    expect(duration(450)).toBe('450ms');
    expect(duration(12_000)).toBe('12s');
    expect(duration(185_000)).toBe('3m 05s');
    expect(duration(3_720_000)).toBe('1h 02m');
    expect(duration(null)).toBe('—');
  });

  it('never shows milliseconds when coarse', () => {
    expect(duration(450, { coarse: true })).toBe('0s');
    expect(duration(1999, { coarse: true })).toBe('1s');
  });
});

describe('elapsed', () => {
  it('measures to now for open spans', () => {
    expect(elapsed('2026-01-01T00:00:00Z', '2026-01-01T00:00:05Z')).toBe(5000);
    expect(
      elapsed('2026-01-01T00:00:00Z', null, Date.parse('2026-01-01T00:01:00Z')),
    ).toBe(60_000);
    expect(elapsed(null, null)).toBeNull();
  });
});

describe('percent', () => {
  it('rounds ratios', () => {
    expect(percent(0.876)).toBe('88%');
    expect(percent(null)).toBe('—');
  });
});

describe('usd', () => {
  it('keeps meaningful precision for small LLM costs', () => {
    expect(usd(null)).toBe('—');
    expect(usd(0)).toBe('$0.00');
    expect(usd(0.00004)).toBe('<$0.0001');
    expect(usd(0.008116)).toBe('$0.0081');
    expect(usd(0.42)).toBe('$0.42');
    expect(usd(0.425)).toBe('$0.425');
    expect(usd(1234.5)).toBe('$1,234.50');
  });
});

describe('compactNumber', () => {
  it('abbreviates large counts', () => {
    expect(compactNumber(950)).toBe('950');
    expect(compactNumber(1572)).toBe('1.6K');
  });
});
