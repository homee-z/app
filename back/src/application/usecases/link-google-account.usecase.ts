import { IUserRepository } from '../repositories/user.repository.interface';
import {
  AccountLockedException,
  GoogleAccountAlreadyLinkedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface LinkGoogleAccountCommand {
  userId: string;
  googleId: string;
  avatarUrl?: string | null;
}

/**
 * Associe un identifiant Google vérifié à un compte utilisateur déjà connecté.
 */
export class LinkGoogleAccountUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  public async execute(command: LinkGoogleAccountCommand): Promise<void> {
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

    if (this.userRepository.findByGoogleId) {
      const existing = await this.userRepository.findByGoogleId(
        command.googleId,
      );
      if (existing && existing.id !== user.id) {
        throw new GoogleAccountAlreadyLinkedException();
      }
    }

    user.linkGoogleAccount(command.googleId, command.avatarUrl);
    await this.userRepository.update(user);
  }
}

