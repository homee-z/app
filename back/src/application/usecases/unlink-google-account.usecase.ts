import { IUserRepository } from '../repositories/user.repository.interface';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { DomainError } from '../../domain/errors/domain.error';
import { ForbiddenError } from '../../domain/errors/forbidden.error';
import {
  AccountLockedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface UnlinkGoogleAccountCommand {
  userId: string;
  currentPassword: string;
}

/**
 * Dissocie le compte Google après vérification du mot de passe actuel
 * afin d'éviter qu'un utilisateur inscrit uniquement via Google ne se retrouve bloqué.
 */
export class UnlinkGoogleAccountUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  public async execute(command: UnlinkGoogleAccountCommand): Promise<void> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) {
      throw new UserNotFoundException(command.userId);
    }

    if (user.isLocked()) {
      const minutesRemaining = Math.ceil(
        (user.lockUntil!.getTime() - Date.now()) / (60 * 1000),
      );
      throw new AccountLockedException(
        minutesRemaining > 0 ? minutesRemaining : 1,
      );
    }

    if (!user.googleId) {
      throw new DomainError("Aucun compte Google n'est associé à ce compte.");
    }

    const isPasswordValid = await this.passwordHasher.compare(
      command.currentPassword,
      user.passwordHash,
    );
    if (!isPasswordValid) {
      user.recordFailedLogin(15, 5);
      await this.userRepository.update(user);
      throw new ForbiddenError('Mot de passe actuel incorrect.');
    }

    user.recordSuccessfulLogin();
    user.unlinkGoogleAccount();
    await this.userRepository.update(user);
  }
}

