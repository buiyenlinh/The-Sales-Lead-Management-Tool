import { describe, expect, it } from 'vitest';
import { formatDate } from '@/features/leads/utils';

describe('formatDate', () => {
  it('returns a fallback for invalid date values', () => {
    expect(formatDate('not-a-date')).toBe('Date unavailable');
  });
});
