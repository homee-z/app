import { RevokeAllOtherSessionsUseCase } from './revoke-all-other-sessions.usecase';
import { InMemoryUserSessionRepository } from '../../../infrastructure/repositories/in-memory/user-session.in-memory.repository';
import { UserSession } from '../../../domain/entities/user-session.entity';

describe('RevokeAllOtherSessionsUseCase', () => {
  it('should revoke all sessions for user except current session', async () => {
    const repo = new InMemoryUserSessionRepository();
    const useCase = new RevokeAllOtherSessionsUseCase(repo);

    await repo.create(
      new UserSession({
        id: 'sess-current',
        userId: 'u1',
        userAgent: 'Chrome',
        ipAddress: '127.0.0.1',
      }),
    );
    await repo.create(
      new UserSession({
        id: 'sess-other-1',
        userId: 'u1',
        userAgent: 'Safari',
        ipAddress: '192.168.1.1',
      }),
    );
    await repo.create(
      new UserSession({
        id: 'sess-other-2',
        userId: 'u1',
        userAgent: 'Firefox',
        ipAddress: '10.0.0.1',
      }),
    );

    await useCase.execute('u1', 'sess-current');

    const current = await repo.findById('sess-current');
    const other1 = await repo.findById('sess-other-1');
    const other2 = await repo.findById('sess-other-2');

    expect(current?.isRevoked).toBe(false);
    expect(other1?.isRevoked).toBe(true);
    expect(other2?.isRevoked).toBe(true);
  });
});

