import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from './safe-redirect';

describe('safeRedirectPath', () => {
  it.each([
    ['/bookings', '/id/bookings'],
    ['/bookings/123', '/id/bookings/123'],
    ['/invoices?status=unpaid', '/id/invoices?status=unpaid'],
    ['/id/bookings/123', '/id/bookings/123'],
    // the language of the sign-in page wins
    ['/en/bookings/123', '/id/bookings/123'],
  ])('returns to %s', (value, expected) => {
    expect(safeRedirectPath(value, 'id')).toBe(expected);
  });

  it.each([
    undefined,
    '',
    '/',
    'bookings',
    '/admin',
    '/bookingsX',
    'https://evil.example/bookings',
    '//evil.example/bookings',
    '/\\evil.example/bookings',
    '/\t/evil.example/bookings',
    'javascript:alert(1)',
    '/bookings/../admin',
    '/bookings/%2e%2e/admin',
    '/bookings%2F..%2Fadmin',
  ])('goes home instead of %j', (value) => {
    expect(safeRedirectPath(value, 'en')).toBe('/en');
  });

  it('ignores a repeated query parameter', () => {
    expect(safeRedirectPath(['/bookings', '/invoices'], 'en')).toBe('/en');
  });
});
