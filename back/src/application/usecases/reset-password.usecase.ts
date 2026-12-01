import { Email } from '../../domain/value-objects/email.value-object';
import { escapeHtml } from '../../domain/utils/html-escape';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { IMailSender } from '../services/mail-sender.interface';
import { validatePasswordPolicy } from '../utils/password-policy';
import {
  InvalidOrExpiredTokenException,
  PasswordReuseException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface ResetPasswordCommand {
  email: string;
  newPassword: string;
  tokenId: string;
}

export class ResetPasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly mailSender?: IMailSender,
  ) {}

  public async execute(
    command: ResetPasswordCommand,
  ): Promise<{ userId: string }> {
    const email = new Email(command.email);
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UserNotFoundException(command.email);
    }

    if (!command.tokenId || !user.hasValidPasswordResetToken(command.tokenId)) {
      throw new InvalidOrExpiredTokenException();
    }

    validatePasswordPolicy(command.newPassword);

    const isSamePassword = await this.passwordHasher.compare(
      command.newPassword,
      user.passwordHash,
    );
    if (isSamePassword) {
      throw new PasswordReuseException();
    }

    const passwordHash = await this.passwordHasher.hash(command.newPassword);
    user.consumePasswordResetToken(command.tokenId);
    user.updatePassword(passwordHash);

    await this.userRepository.update(user);

    if (this.mailSender) {
      await this.mailSender.sendMail({
        to: user.email.getValue(),
        subject: 'Alerte sécurité : Votre mot de passe a été modifié',
        html: `<p>Bonjour ${escapeHtml(user.firstName)},</p><p>Votre mot de passe Homee-z a été modifié avec succès.</p>`,
      });
    }

    return { userId: user.id };
  }
}
