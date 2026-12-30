import {
  BadRequestException,
  StandardSchemaValidationPipe,
} from '@nestjs/common';

// zod's names for its own length checks, said the way this API's rules say them
const RENAMED: Record<string, string> = {
  too_small: 'too_short',
  too_big: 'too_long',
};

type Issue = {
  path?: ReadonlyArray<PropertyKey | { key: PropertyKey }>;
};

/** what went wrong with one field, as a code that stays the same when a message is reworded */
function toFieldError(issue: Issue) {
  // a rule of our own names itself in params.code; zod's built-in checks only have `code`
  const { code, params } = issue as {
    code?: string;
    params?: { code?: string };
  };
  const name = params?.code ?? code ?? 'invalid';
  const field = (issue.path ?? [])
    .map((part) => String(typeof part === 'object' ? part.key : part))
    .join('.');

  return { field, code: RENAMED[name] ?? name };
}

/** Nest's validation pipe, whose 400 also carries `errors` for a client to translate */
export class CodedValidationPipe extends StandardSchemaValidationPipe {
  constructor() {
    super();
    this.exceptionFactory = (issues) =>
      new BadRequestException({
        statusCode: 400,
        error: 'Bad Request',
        // the same sentences as before, for people reading the responses
        message: this.formatIssueMessages(issues),
        errors: issues.map(toFieldError),
      });
  }
}
