import { Email } from '../../domain/value-objects/email.value-object';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IAuthMailer } from '../services/auth-mailer.interface';
import {
  AccountLockedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface RequestPasswordResetCommand {
  email: string;
  resetPasswordUrl: string;
  tokenId: string;
}

export class RequestPasswordResetUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly authMailer: IAuthMailer,
  ) {}

  public async execute(
    command: RequestPasswordResetCommand,
  ): Promise<{ userId: string; email: string }> {
    const email = new Email(command.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UserNotFoundException(command.email);
    }

    if (user.isLocked()) {
      throw new AccountLockedException(15);
    }

    user.setPasswordResetToken(command.tokenId);
    await this.userRepository.update(user);

    await this.authMailer.sendPasswordReset({
      to: user.email.getValue(),
      firstName: user.firstName,
      resetPasswordUrl: command.resetPasswordUrl,
    });

    return {
      userId: user.id,
      email: user.email.getValue(),
    };
  }
}
