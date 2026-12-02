import { ListUserSessionsUseCase } from './list-user-sessions.usecase';
import { InMemoryUserSessionRepository } from '../../../infrastructure/repositories/in-memory/user-session.in-memory.repository';
import { UserSession } from '../../../domain/entities/user-session.entity';

describe('ListUserSessionsUseCase', () => {
  it('should list all active sessions for a user and identify current session', async () => {
    const repo = new InMemoryUserSessionRepository();
    const useCase = new ListUserSessionsUseCase(repo);

    await repo.create(
      new UserSession({
        id: 'sess-1',
        userId: 'u1',
        userAgent: 'Chrome on macOS',
        ipAddress: '127.0.0.1',
      }),
    );
    await repo.create(
      new UserSession({
        id: 'sess-2',
        userId: 'u1',
        userAgent: 'Safari on iPhone',
        ipAddress: '192.168.1.1',
      }),
    );
    await repo.create(
      new UserSession({
        id: 'sess-3',
        userId: 'u2',
        userAgent: 'Firefox',
        ipAddress: '10.0.0.1',
      }),
    );

    const result = await useCase.execute('u1', 'sess-1');

    expect(result).toHaveLength(2);
    const current = result.find((s) => s.id === 'sess-1');
    const other = result.find((s) => s.id === 'sess-2');
    expect(current?.isCurrent).toBe(true);
    expect(other?.isCurrent).toBe(false);
  });
});
