import { Email } from '../../domain/value-objects/email.value-object';
import { IUserRepository } from '../repositories/user.repository.interface';
import {
  AccountLockedException,
  InvalidOrExpiredTokenException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface VerifyEmailCommand {
  email: string;
  tokenId: string;
}

export interface VerifyEmailResult {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  requiresTwoFactor: boolean;
}

export class VerifyEmailUseCase {
  constructor(private readonly userRepository: IUserRepository) {}

  public async execute(command: VerifyEmailCommand): Promise<VerifyEmailResult> {
    const email = new Email(command.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UserNotFoundException(command.email);
    }

    if (user.isLocked()) {
      throw new AccountLockedException(15);
    }

    if (!command.tokenId || !user.consumeVerificationToken(command.tokenId)) {
      throw new InvalidOrExpiredTokenException();
    }

    await this.userRepository.update(user);

    return {
      userId: user.id,
      email: user.email.getValue(),
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      requiresTwoFactor: user.twoFactorEnabled,
    };
  }
}

