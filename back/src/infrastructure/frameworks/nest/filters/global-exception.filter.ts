import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { Request, Response } from 'express';
import { DomainError } from '../../../../domain/errors/domain.error';
import { NotFoundError } from '../../../../domain/errors/not-found.error';
import { ConflictError } from '../../../../domain/errors/conflict.error';
import { ForbiddenError } from '../../../../domain/errors/forbidden.error';

interface AuthenticatedRequest extends Request {
  user?: { sub?: string };
}

function reportServerError(
  exception: unknown,
  statusCode: number,
  request: AuthenticatedRequest | undefined,
): void {
  Sentry.withScope((scope) => {
    scope.setTag('http.status_code', statusCode);

    if (request) {
      scope.setTag('http.method', request.method);
      scope.setContext('http_request', {
        method: request.method,
        path: request.path ?? request.url,
      });

      if (request.user?.sub) {
        scope.setUser({ id: String(request.user.sub) });
      }
    }

    Sentry.captureException(exception);
  });
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<AuthenticatedRequest>();

    if (exception instanceof NotFoundError) {
      response.status(HttpStatus.NOT_FOUND).json({
        statusCode: HttpStatus.NOT_FOUND,
        message: exception.message,
      });
      return;
    }

    if (exception instanceof ForbiddenError) {
      response.status(HttpStatus.FORBIDDEN).json({
        statusCode: HttpStatus.FORBIDDEN,
        message: exception.message,
      });
      return;
    }

    if (exception instanceof ConflictError) {
      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message: exception.message,
      });
      return;
    }

    if (exception instanceof DomainError) {
      response.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: exception.message,
      });
      return;
    }

    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = 'Internal server error';
    let errors: string[] | undefined;

    if (isHttpException) {
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (exceptionResponse && typeof exceptionResponse === 'object') {
        const res = exceptionResponse as Record<string, unknown>;

        if (Array.isArray(res.message)) {
          message = 'Validation failed';
          errors = res.message as string[];
        } else if (typeof res.message === 'string') {
          message = res.message;
        }
      }

      if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
        reportServerError(exception, statusCode, request);
      }
    } else {
      console.error(exception);
      reportServerError(exception, statusCode, request);
    }

    response.status(statusCode).json({
      statusCode,
      message,
      ...(errors ? { errors } : {}),
    });
  }
}
