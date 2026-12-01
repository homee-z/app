import { UserSession } from '../../domain/entities/user-session.entity';

export const USER_SESSION_REPOSITORY = Symbol('USER_SESSION_REPOSITORY');

export interface IUserSessionRepository {
  create(session: UserSession): Promise<void>;
  findById(id: string): Promise<UserSession | null>;
  findByUserId(userId: string): Promise<UserSession[]>;
  update(session: UserSession): Promise<void>;
  revoke(id: string): Promise<void>;
  revokeAllForUserExcept(userId: string, currentSessionId?: string): Promise<void>;
  deleteAllForUser(userId: string): Promise<void>;
}

