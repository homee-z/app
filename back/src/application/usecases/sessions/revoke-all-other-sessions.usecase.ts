import { IUserSessionRepository } from '../../repositories/user-session.repository.interface';

export class RevokeAllOtherSessionsUseCase {
  constructor(private readonly sessionRepo: IUserSessionRepository) {}

  async execute(userId: string, currentSessionId?: string): Promise<void> {
    await this.sessionRepo.revokeAllForUserExcept(userId, currentSessionId);
  }
}

