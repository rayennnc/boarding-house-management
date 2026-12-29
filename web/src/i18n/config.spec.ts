import { describe, expect, it } from 'vitest';
import { isLocale, pathInLocale } from './config';

describe('isLocale', () => {
  it('accepts only the languages the app has', () => {
    expect(isLocale('id')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale('ID')).toBe(false);
  });
});

describe('pathInLocale', () => {
  it('keeps the page and changes the language', () => {
    expect(pathInLocale('/id', 'en')).toBe('/en');
    expect(pathInLocale('/id/login', 'en')).toBe('/en/login');
    expect(pathInLocale('/en/bookings/1', 'id')).toBe('/id/bookings/1');
  });

  it('goes to the home page from a path without a language', () => {
    expect(pathInLocale('/', 'en')).toBe('/en');
    expect(pathInLocale('/fr/login', 'en')).toBe('/en');
  });
});
