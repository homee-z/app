import { randomInt } from 'crypto';
import { Email } from '../../domain/value-objects/email.value-object';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IAuthMailer } from '../services/auth-mailer.interface';
import {
  AccountLockedException,
  EmailNotVerifiedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface RequestMagicLinkCommand {
  email: string;
  magicLinkUrl: string;
  tokenId: string;
  code?: string;
}

export class RequestMagicLinkUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly authMailer: IAuthMailer,
  ) {}

  public async execute(
    command: RequestMagicLinkCommand,
  ): Promise<{ userId: string; email: string }> {
    const email = new Email(command.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UserNotFoundException(command.email);
    }

    if (user.isLocked()) {
      throw new AccountLockedException(15);
    }

    if (!user.isVerified) {
      throw new EmailNotVerifiedException();
    }

    const code =
      command.code ?? randomInt(0, 1_000_000).toString().padStart(6, '0');

    user.setMagicLinkToken(command.tokenId, code);
    await this.userRepository.update(user);

    await this.authMailer.sendMagicLink({
      to: user.email.getValue(),
      firstName: user.firstName,
      magicLinkUrl: command.magicLinkUrl,
      code,
    });

    return {
      userId: user.id,
      email: user.email.getValue(),
    };
  }
}
