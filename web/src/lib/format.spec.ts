import { describe, expect, it } from 'vitest';
import { formatDate, formatRupiah } from './format';

// Intl puts no-break spaces between the currency and the number
const plain = (text: string) => text.replace(/\s/g, ' ');

describe('formatRupiah', () => {
  it('writes whole rupiah in both languages', () => {
    expect(plain(formatRupiah(1500000, 'id'))).toBe('Rp 1.500.000');
    expect(plain(formatRupiah(1500000, 'en'))).toBe('IDR 1,500,000');
  });
});

describe('formatDate', () => {
  it('writes the same day in both languages', () => {
    expect(formatDate('2027-01-01', 'id')).toBe('1 Januari 2027');
    expect(formatDate('2027-01-01', 'en')).toBe('January 1, 2027');
  });
});
