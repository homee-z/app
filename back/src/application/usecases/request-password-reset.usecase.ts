import { Email } from '../../domain/value-objects/email.value-object';
import { escapeHtml } from '../../domain/utils/html-escape';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IMailSender } from '../services/mail-sender.interface';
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
    private readonly mailSender: IMailSender,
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

    const safeFirstName = escapeHtml(user.firstName);
    const safeUrl = escapeHtml(command.resetPasswordUrl);

    await this.mailSender.sendMail({
      to: user.email.getValue(),
      subject: 'Réinitialisation de votre mot de passe Homee-z',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #111827;">Bonjour ${safeFirstName},</h2>
          <p style="color: #374151; font-size: 16px;">Vous avez demandé la réinitialisation de votre mot de passe sur Homee-z.</p>
          <p style="color: #374151; font-size: 16px;">Cliquez sur le bouton ci-dessous pour choisir un nouveau mot de passe (ce lien est valable pendant 15 minutes) :</p>
          <p style="margin: 30px 0;">
            <a href="${safeUrl}" style="background-color: #c1622a; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Réinitialiser mon mot de passe
            </a>
          </p>
          <p style="color: #6b7280; font-size: 14px;">Ou copiez ce lien dans votre navigateur :<br /><a href="${safeUrl}">${safeUrl}</a></p>
          <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 20px 0;" />
          <p style="color: #9ca3af; font-size: 12px;">Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email en toute sécurité.</p>
        </div>
      `,
    });

    return {
      userId: user.id,
      email: user.email.getValue(),
    };
  }
}
