import { BadRequestException } from '@nestjs/common';
import { ParseIsoDatePipe } from './parse-iso-date.pipe.js';

describe('ParseIsoDatePipe', () => {
  const pipe = new ParseIsoDatePipe();

  it.each(['2026-12-20', '2028-02-29', '2026-01-01', '2026-12-31'])(
    'returns %s unchanged, as a string',
    (value) => {
      expect(pipe.transform(value)).toBe(value);
    },
  );

  it.each([
    ['a February 29 in a non-leap year', '2027-02-29'],
    ['April 31', '2026-04-31'],
    ['month 13', '2026-13-01'],
    ['month 0', '2026-00-10'],
    ['day 0', '2026-12-00'],
    ['a one-digit month and day', '2026-1-5'],
    ['no separators', '20261220'],
    ['a date with a time', '2026-12-20T10:00:00Z'],
    ['surrounding spaces', ' 2026-12-20 '],
    ['an empty string', ''],
    ['text', 'tomorrow'],
  ])('rejects %s (%s)', (_label, value) => {
    expect(() => pipe.transform(value)).toThrow(BadRequestException);
  });

  it.each([
    ['an array (a repeated query parameter)', ['2026-12-20', '2026-12-21']],
    ['null', null],
    ['a number', 20261220],
    ['an object', {}],
  ])('rejects %s', (_label, value) => {
    expect(() => pipe.transform(value)).toThrow(BadRequestException);
  });

  it('rejects a missing value by default', () => {
    expect(() => pipe.transform(undefined)).toThrow(BadRequestException);
  });

  it('lets a missing value through when optional', () => {
    const optionalPipe = new ParseIsoDatePipe({ optional: true });

    expect(optionalPipe.transform(undefined)).toBeUndefined();
  });

  it('still validates a present value when optional', () => {
    const optionalPipe = new ParseIsoDatePipe({ optional: true });

    expect(() => optionalPipe.transform('2026-02-30')).toThrow(
      BadRequestException,
    );
  });
});
