import { IUserSessionRepository } from '../../repositories/user-session.repository.interface';
import { DomainError } from '../../../domain/errors/domain.error';

export class SessionNotFoundException extends DomainError {
  constructor() {
    super('Session introuvable ou déjà révoquée');
    this.name = 'SessionNotFoundException';
  }
}

export class SessionForbiddenException extends DomainError {
  constructor() {
    super('Vous ne pouvez pas révoquer une session qui ne vous appartient pas');
    this.name = 'SessionForbiddenException';
  }
}

export class RevokeUserSessionUseCase {
  constructor(private readonly sessionRepo: IUserSessionRepository) {}

  async execute(userId: string, sessionId: string): Promise<void> {
    const session = await this.sessionRepo.findById(sessionId);
    if (!session || session.isRevoked) {
      throw new SessionNotFoundException();
    }
    if (session.userId !== userId) {
      throw new SessionForbiddenException();
    }
    await this.sessionRepo.revoke(sessionId);
  }
}

