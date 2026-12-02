import { IUserSessionRepository } from '../../../application/repositories/user-session.repository.interface';
import { UserSession } from '../../../domain/entities/user-session.entity';

export class InMemoryUserSessionRepository implements IUserSessionRepository {
  private sessions: Map<string, UserSession> = new Map();

  async create(session: UserSession): Promise<void> {
    this.sessions.set(session.id, session);
  }

  async findById(id: string): Promise<UserSession | null> {
    return this.sessions.get(id) ?? null;
  }

  async findByUserId(userId: string): Promise<UserSession[]> {
    return Array.from(this.sessions.values())
      .filter((s) => s.userId === userId && !s.isRevoked)
      .sort((a, b) => b.lastActiveAt.getTime() - a.lastActiveAt.getTime());
  }

  async update(session: UserSession): Promise<void> {
    this.sessions.set(session.id, session);
  }

  async revoke(id: string): Promise<void> {
    const session = this.sessions.get(id);
    if (session) {
      session.revoke();
      this.sessions.set(id, session);
    }
  }

  async revokeAllForUserExcept(
    userId: string,
    currentSessionId?: string,
  ): Promise<void> {
    for (const [id, session] of this.sessions.entries()) {
      if (session.userId === userId && id !== currentSessionId) {
        session.revoke();
        this.sessions.set(id, session);
      }
    }
  }

  async deleteAllForUser(userId: string): Promise<void> {
    for (const [id, session] of this.sessions.entries()) {
      if (session.userId === userId) {
        this.sessions.delete(id);
      }
    }
  }
}

