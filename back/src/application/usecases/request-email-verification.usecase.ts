import { Email } from '../../domain/value-objects/email.value-object';
import { escapeHtml } from '../../domain/utils/html-escape';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IMailSender } from '../services/mail-sender.interface';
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
    private readonly mailSender: IMailSender,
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

    const safeFirstName = escapeHtml(user.firstName);
    const safeUrl = escapeHtml(command.verificationUrl);

    await this.mailSender.sendMail({
      to: user.email.getValue(),
      subject: 'Confirmez votre adresse email Homee-z',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #111827;">Bonjour ${safeFirstName},</h2>
          <p style="color: #374151; font-size: 16px;">Cliquez sur le bouton ci-dessous pour confirmer votre adresse email Homee-z :</p>
          <p style="margin: 30px 0;">
            <a href="${safeUrl}" style="background-color: #c1622a; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              Confirmer mon adresse email
            </a>
          </p>
          <p style="color: #6b7280; font-size: 14px;">Ou copiez ce lien dans votre navigateur :<br /><a href="${safeUrl}">${safeUrl}</a></p>
        </div>
      `,
    });
  }
}

