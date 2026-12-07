import { PurgeUnverifiedUsersUseCase, DEFAULT_UNVERIFIED_ACCOUNT_TTL_MS } from './purge-unverified-users.usecase';
import { IUserRepository } from '../repositories/user.repository.interface';

describe('PurgeUnverifiedUsersUseCase', () => {
  it('deletes unverified users older than the retention period', async () => {
    const deleteUnverifiedOlderThan = jest.fn().mockResolvedValue(3);
    const repo = { deleteUnverifiedOlderThan } as unknown as IUserRepository;
    const useCase = new PurgeUnverifiedUsersUseCase(repo);

    const now = new Date('2026-12-07T12:00:00.000Z');
    const deleted = await useCase.execute(now);

    expect(deleted).toBe(3);
    expect(deleteUnverifiedOlderThan).toHaveBeenCalledWith(
      new Date(now.getTime() - DEFAULT_UNVERIFIED_ACCOUNT_TTL_MS),
    );
  });

  it('returns 0 when the repository does not support cleanup', async () => {
    const repo = {} as IUserRepository;
    const useCase = new PurgeUnverifiedUsersUseCase(repo);

    await expect(useCase.execute()).resolves.toBe(0);
  });
});

