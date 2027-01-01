import { describe, expect, it } from 'vitest';
import { formatDate, formatDateTime, formatRupiah } from './format';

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

describe('formatDateTime', () => {
  it('shows the clock of the given time zone, not the one of this machine', () => {
    const instant = '2027-01-01T07:30:00.000Z';

    expect(plain(formatDateTime(instant, 'id', 'Asia/Jakarta'))).toBe(
      '1 Januari pukul 14.30 WIB',
    );
    expect(plain(formatDateTime(instant, 'en', 'Asia/Jakarta'))).toBe(
      'January 1 at 2:30 PM GMT+7',
    );
  });
});
