import {
  RevokeUserSessionUseCase,
  SessionForbiddenException,
  SessionNotFoundException,
} from './revoke-user-session.usecase';
import { InMemoryUserSessionRepository } from '../../../infrastructure/repositories/in-memory/user-session.in-memory.repository';
import { UserSession } from '../../../domain/entities/user-session.entity';

describe('RevokeUserSessionUseCase', () => {
  let repo: InMemoryUserSessionRepository;
  let useCase: RevokeUserSessionUseCase;

  beforeEach(() => {
    repo = new InMemoryUserSessionRepository();
    useCase = new RevokeUserSessionUseCase(repo);
  });

  it('should revoke user session when owned by user', async () => {
    await repo.create(
      new UserSession({
        id: 'sess-1',
        userId: 'u1',
        userAgent: 'Chrome',
        ipAddress: '127.0.0.1',
      }),
    );

    await useCase.execute('u1', 'sess-1');

    const session = await repo.findById('sess-1');
    expect(session?.isRevoked).toBe(true);
  });

  it('should throw SessionNotFoundException if session does not exist', async () => {
    await expect(useCase.execute('u1', 'nonexistent')).rejects.toThrow(
      SessionNotFoundException,
    );
  });

  it('should throw SessionForbiddenException if session belongs to another user', async () => {
    await repo.create(
      new UserSession({
        id: 'sess-2',
        userId: 'u2',
        userAgent: 'Safari',
        ipAddress: '127.0.0.1',
      }),
    );

    await expect(useCase.execute('u1', 'sess-2')).rejects.toThrow(
      SessionForbiddenException,
    );
  });
});

