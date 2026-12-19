import { BadRequestException, Injectable, Optional, PipeTransform } from '@nestjs/common';

export interface ParseIsoDatePipeOptions {
    /** when true, a missing value (undefined) passed through instead of failing */
    optional?: boolean;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** true for a real calendar date written as YYYY-MM-DD (2026-02-30 is invalid) */
function isCalendarDate(text: string): boolean {
    const match = ISO_DATE.exec(text);
    if (!match) return false;
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );
}

/** validates a YYYY-MM-DD string without Date conversion to prevent timezone shifts before $n::date */
@Injectable()
export class ParseIsoDatePipe implements PipeTransform<unknown, string | undefined> {
    constructor(@Optional() private readonly options: ParseIsoDatePipeOptions = {}, ) {}

    transform(value: unknown): string | undefined {
        if (value === undefined && this.options.optional) return undefined;
        if (typeof value !== 'string' || !isCalendarDate(value)) {
            throw new BadRequestException(
                'Validation failed (a date in YYYY-MM-DD format is expected)',
            );
        }
        return value;
    }
}