import { types } from 'pg';
import { parseBigintAsNumber, pgTypes } from './pg-types.js';

describe('parseBigintAsNumber', () => {
  it.each([
    ['0', 0],
    ['1500000', 1_500_000],
    ['-250000', -250_000],
    [String(Number.MAX_SAFE_INTEGER), Number.MAX_SAFE_INTEGER],
    [String(Number.MIN_SAFE_INTEGER), Number.MIN_SAFE_INTEGER],
  ])('parses %s as a number', (text, expected) => {
    expect(parseBigintAsNumber(text)).toBe(expected);
  });

  it.each([
    String(Number.MAX_SAFE_INTEGER + 1),
    '9007199254740993',
    String(Number.MIN_SAFE_INTEGER - 1),
    '9223372036854775807', // the largest bigint
  ])('throws for %s, which a number cannot hold exactly', (text) => {
    expect(() => parseBigintAsNumber(text)).toThrow(RangeError);
  });
});

describe('pgTypes', () => {
  it('parses bigint (int8) as a number', () => {
    const parse = pgTypes.getTypeParser(types.builtins.INT8, 'text');

    expect(parse('42')).toBe(42);
  });

  it('keeps the pg default for other types', () => {
    const text = pgTypes.getTypeParser(types.builtins.TEXT, 'text');
    const numeric = pgTypes.getTypeParser(types.builtins.NUMERIC, 'text');

    expect(text('abc')).toBe('abc');
    // numeric (for example sum() of a bigint column) stays a string on purpose.
    expect(numeric('12.50')).toBe('12.50');
  });
});
