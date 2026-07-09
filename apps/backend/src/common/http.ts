import {
  ArgumentsHost,
  Catch,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  type ExceptionFilter,
  type PipeTransform,
} from '@nestjs/common';
import type { Response } from 'express';
import { HomeOsError, type ApiError, type ApiErrorCode } from '@homeos/types';
import type { ZodType } from 'zod';

/**
 * Validation pipe backed by the same Zod schemas the client uses.
 *
 * A DTO class with `class-validator` decorators would be a second declaration of
 * a shape we already own in @homeos/types — and the two would drift. This pipe
 * takes the schema directly, so the contract has exactly one definition.
 */
export class ZodValidationPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (result.success) return result.data;

    const fieldErrors: Record<string, string[]> = {};
    for (const issue of result.error.issues) {
      const path = issue.path.join('.') || '(root)';
      (fieldErrors[path] ??= []).push(issue.message);
    }

    throw new HomeOsError('VALIDATION_FAILED', 'The request body is invalid.', fieldErrors);
  }
}

const STATUS_BY_CODE: Record<ApiErrorCode, HttpStatus> = {
  BAD_REQUEST: HttpStatus.BAD_REQUEST,
  UNAUTHENTICATED: HttpStatus.UNAUTHORIZED,
  FORBIDDEN: HttpStatus.FORBIDDEN,
  NOT_FOUND: HttpStatus.NOT_FOUND,
  CONFLICT: HttpStatus.CONFLICT,
  VALIDATION_FAILED: HttpStatus.UNPROCESSABLE_ENTITY,
  RATE_LIMITED: HttpStatus.TOO_MANY_REQUESTS,
  PLAN_LIMIT_REACHED: HttpStatus.PAYMENT_REQUIRED,
  PROVIDER_UNAVAILABLE: HttpStatus.SERVICE_UNAVAILABLE,
  INTERNAL: HttpStatus.INTERNAL_SERVER_ERROR,
};

/**
 * Every error leaves the API in the same `ApiError` envelope.
 *
 * Unknown exceptions are logged in full and reported as a bare INTERNAL with a
 * request id — the message and stack never cross the wire, because an ORM error
 * string is a schema disclosure.
 */
@Catch()
@Injectable()
export class HomeOsExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HomeOsExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const requestId = response.getHeader('x-request-id');

    if (exception instanceof HomeOsError) {
      const body: ApiError = {
        code: exception.code,
        message: exception.message,
        ...(exception.fieldErrors ? { fieldErrors: exception.fieldErrors } : {}),
        ...(typeof requestId === 'string' ? { requestId } : {}),
      };
      response.status(STATUS_BY_CODE[exception.code]).json(body);
      return;
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const code: ApiErrorCode =
        status === HttpStatus.UNAUTHORIZED
          ? 'UNAUTHENTICATED'
          : status === HttpStatus.FORBIDDEN
            ? 'FORBIDDEN'
            : status === HttpStatus.NOT_FOUND
              ? 'NOT_FOUND'
              : status === HttpStatus.TOO_MANY_REQUESTS
                ? 'RATE_LIMITED'
                : 'BAD_REQUEST';

      const body: ApiError = {
        code,
        message: exception.message,
        ...(typeof requestId === 'string' ? { requestId } : {}),
      };
      response.status(status).json(body);
      return;
    }

    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : exception,
    );

    const body: ApiError = {
      code: 'INTERNAL',
      message: 'Something went wrong on our end.',
      ...(typeof requestId === 'string' ? { requestId } : {}),
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }
}
