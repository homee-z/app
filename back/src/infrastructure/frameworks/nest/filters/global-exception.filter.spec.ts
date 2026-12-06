import {
  ArgumentsHost,
  BadRequestException,
  HttpStatus,
  InternalServerErrorException,
} from '@nestjs/common';
import * as Sentry from '@sentry/nestjs';
import { GlobalExceptionFilter } from './global-exception.filter';
import { NotFoundError } from '../../../../domain/errors/not-found.error';
import { DomainError } from '../../../../domain/errors/domain.error';

const mockScope = {
  setTag: jest.fn(),
  setContext: jest.fn(),
  setUser: jest.fn(),
};

jest.mock('@sentry/nestjs', () => ({
  captureException: jest.fn(),
  withScope: jest.fn((callback: (scope: typeof mockScope) => void) =>
    callback(mockScope),
  ),
}));

function createMockHost(userSub?: string) {
  const json = jest.fn();
  const status = jest.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({
        method: 'POST',
        path: '/households/123/budget',
        url: '/households/123/budget',
        ...(userSub ? { user: { sub: userSub } } : {}),
      }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('GlobalExceptionFilter', () => {
  let filter: GlobalExceptionFilter;

  beforeEach(() => {
    filter = new GlobalExceptionFilter();
    jest.clearAllMocks();
  });

  it('does not report expected domain errors or 4xx HTTP exceptions to Sentry', () => {
    const first = createMockHost();
    filter.catch(new NotFoundError('Introuvable'), first.host);
    expect(first.status).toHaveBeenCalledWith(HttpStatus.NOT_FOUND);

    const second = createMockHost();
    filter.catch(new DomainError('Invalide'), second.host);
    expect(second.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);

    const third = createMockHost();
    filter.catch(new BadRequestException('Requête invalide'), third.host);
    expect(third.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);

    expect(Sentry.captureException).not.toHaveBeenCalled();
  });

  it('reports unexpected errors and 5xx HTTP exceptions with HTTP and user ID context', () => {
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    const unexpected = new Error('Database crash');
    const first = createMockHost('user-42');
    filter.catch(unexpected, first.host);
    expect(first.status).toHaveBeenCalledWith(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(mockScope.setTag).toHaveBeenCalledWith('http.status_code', 500);
    expect(mockScope.setTag).toHaveBeenCalledWith('http.method', 'POST');
    expect(mockScope.setContext).toHaveBeenCalledWith('http_request', {
      method: 'POST',
      path: '/households/123/budget',
    });
    expect(mockScope.setUser).toHaveBeenCalledWith({ id: 'user-42' });
    expect(Sentry.captureException).toHaveBeenCalledWith(unexpected);

    const serverHttpError = new InternalServerErrorException('Downstream fail');
    const second = createMockHost();
    filter.catch(serverHttpError, second.host);
    expect(second.status).toHaveBeenCalledWith(
      HttpStatus.INTERNAL_SERVER_ERROR,
    );
    expect(Sentry.captureException).toHaveBeenCalledWith(serverHttpError);

    consoleSpy.mockRestore();
  });
});
