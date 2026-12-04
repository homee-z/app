import { Email } from '../../domain/value-objects/email.value-object';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IAuthMailer } from '../services/auth-mailer.interface';
import {
  AccountLockedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface RequestEmailVerificationCommand {
  email: string;
  verificationUrl: string;
  tokenId: string;
}

export class RequestEmailVerificationUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly authMailer: IAuthMailer,
  ) {}

  public async execute(command: RequestEmailVerificationCommand): Promise<void> {
    const email = new Email(command.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UserNotFoundException(command.email);
    }

    if (user.isLocked()) {
      throw new AccountLockedException(15);
    }

    if (user.isVerified) {
      return;
    }

    user.setVerificationToken(command.tokenId);
    await this.userRepository.update(user);

    await this.authMailer.sendEmailVerification({
      to: user.email.getValue(),
      firstName: user.firstName,
      verificationUrl: command.verificationUrl,
      isResend: true,
    });
  }
}

