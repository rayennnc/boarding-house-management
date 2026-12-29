import { describe, expect, it } from 'vitest';
import { parseIsoDate } from './iso-date';

describe('parseIsoDate', () => {
  it('keeps a real date', () => {
    expect(parseIsoDate('2027-01-31')).toBe('2027-01-31');
    expect(parseIsoDate('2028-02-29')).toBe('2028-02-29');
  });

  it.each([
    undefined,
    '',
    '2027-02-30',
    '2027-13-01',
    '31-01-2027',
    '2027-1-1',
    '2027-01-31&moveIn=2027-02-01',
  ])('ignores %j', (value) => {
    expect(parseIsoDate(value)).toBeUndefined();
  });

  it('ignores a repeated query parameter', () => {
    expect(parseIsoDate(['2027-01-01', '2027-02-01'])).toBeUndefined();
  });
});
