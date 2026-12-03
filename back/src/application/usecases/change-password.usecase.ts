import { escapeHtml } from '../../domain/utils/html-escape';
import { ForbiddenError } from '../../domain/errors/forbidden.error';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import { IMailSender } from '../services/mail-sender.interface';
import { validatePasswordPolicy } from '../utils/password-policy';
import {
  AccountLockedException,
  InvalidTwoFactorCodeException,
  PasswordReuseException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface ChangePasswordCommand {
  userId: string;
  currentPassword?: string;
  newPassword: string;
  twoFactorCode?: string;
  isInitialSetup?: boolean;
}

export class ChangePasswordUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly twoFactorService?: ITwoFactorService,
    private readonly mailSender?: IMailSender,
  ) {}

  public async execute(command: ChangePasswordCommand): Promise<void> {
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

    if (command.isInitialSetup) {
      if (user.hasPassword) {
        throw new ForbiddenError(
          'Un mot de passe est déjà défini sur ce compte. Utilisez la modification de mot de passe.',
        );
      }
    } else {
      const isCurrentPasswordValid = command.currentPassword
        ? await this.passwordHasher.compare(
            command.currentPassword,
            user.passwordHash,
          )
        : false;
      if (!isCurrentPasswordValid) {
        user.recordFailedLogin();
        await this.userRepository.update(user);
        throw new ForbiddenError('Mot de passe actuel incorrect.');
      }
    }

    if (user.twoFactorEnabled) {
      const secret = user.getTwoFactorSecret();
      const code = command.twoFactorCode?.trim();
      const isCodeValid =
        Boolean(code) &&
        Boolean(secret) &&
        Boolean(this.twoFactorService?.verifyToken(code!, secret!));

      if (!isCodeValid) {
        user.recordFailedLogin();
        await this.userRepository.update(user);
        throw new InvalidTwoFactorCodeException();
      }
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
    user.recordSuccessfulLogin();
    user.updatePassword(passwordHash);
    await this.userRepository.update(user);

    if (this.mailSender) {
      await this.mailSender.sendMail({
        to: user.email.getValue(),
        subject: 'Alerte sécurité : Votre mot de passe a été modifié',
        html: `<p>Bonjour ${escapeHtml(user.firstName)},</p><p>Votre mot de passe Homee-z a été modifié avec succès depuis vos paramètres de sécurité.</p>`,
      });
    }
  }
}

