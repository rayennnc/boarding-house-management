import { types, type CustomTypesConfig } from 'pg';

/**
 * node-postgres returns bigint (int8) columns as strings, because a bigint can be larger
 * than a JavaScript number holds exactly. Money in this project is whole rupiah, far below
 * that limit, so the API works with plain numbers. A value beyond the safe-integer limit
 * throws instead of silently losing digits.
 *
 * Note: sum() over a bigint column returns numeric, and pg still returns numeric as a
 * string. Cast it in SQL (sum(...)::bigint) when a query needs a number.
 */
export function parseBigintAsNumber(value: string): number {
    const parsed = Number(value);
    if (!Number.isSafeInteger(parsed)) {
        throw new RangeError(
            `bigint value ${value} is outside the safe integer range`,
        );
    }
    return parsed;
}

/**
 * Type parsers for a pool: bigint becomes a number, every other type keeps the pg default.
 * It is passed as the `types` option when the pool is created, so the rule lives in one
 * place and pg's global parsers stay untouched.
 */
export const pgTypes: CustomTypesConfig = {
    getTypeParser: (id, format) =>
        id === types.builtins.INT8 && format !== 'binary' ? parseBigintAsNumber : types.getTypeParser(id, format),
};
