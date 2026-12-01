import { IUserSessionRepository } from '../../repositories/user-session.repository.interface';

export interface UserSessionView {
  id: string;
  userAgent: string;
  ipAddress: string;
  createdAt: Date;
  lastActiveAt: Date;
  isCurrent: boolean;
}

export class ListUserSessionsUseCase {
  constructor(private readonly sessionRepo: IUserSessionRepository) {}

  async execute(
    userId: string,
    currentSessionId?: string,
  ): Promise<UserSessionView[]> {
    const sessions = await this.sessionRepo.findByUserId(userId);
    return sessions.map((session) => ({
      id: session.id,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      createdAt: session.createdAt,
      lastActiveAt: session.lastActiveAt,
      isCurrent: session.id === currentSessionId,
    }));
  }
}

