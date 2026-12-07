import { IUserRepository } from '../repositories/user.repository.interface';

export const DEFAULT_UNVERIFIED_ACCOUNT_TTL_MS = 48 * 60 * 60 * 1000;

/**
 * Purges unverified user accounts older than the configured retention period
 * (CNIL data minimization for abandoned sign-ups).
 */
export class PurgeUnverifiedUsersUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly ttlMs: number = DEFAULT_UNVERIFIED_ACCOUNT_TTL_MS,
  ) {}

  public async execute(now: Date = new Date()): Promise<number> {
    if (!this.userRepository.deleteUnverifiedOlderThan) {
      return 0;
    }
    const cutoffDate = new Date(now.getTime() - this.ttlMs);
    return this.userRepository.deleteUnverifiedOlderThan(cutoffDate);
  }
}

