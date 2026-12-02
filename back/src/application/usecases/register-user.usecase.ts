import { randomUUID } from 'crypto';
import { User, UserRole } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { escapeHtml } from '../../domain/utils/html-escape';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { IMailSender } from '../services/mail-sender.interface';
import { validatePasswordPolicy } from '../utils/password-policy';
import { UserAlreadyExistsException } from '../exceptions/auth.exceptions';

export interface RegisterUserCommand {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role?: UserRole;
  verificationTokenId?: string;
  verificationUrl?: string;
}

export interface RegisterUserResult {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  isVerified: boolean;
}

export class RegisterUserUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly mailSender?: IMailSender,
  ) {}

  public async execute(command: RegisterUserCommand): Promise<RegisterUserResult> {
    const email = new Email(command.email);

    validatePasswordPolicy(command.password);

    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      // Équilibre le temps de réponse avec une inscription réelle (anti timing-attack).
      await this.passwordHasher.hash(command.password);
      throw new UserAlreadyExistsException(email.getValue());
    }

    const passwordHash = await this.passwordHasher.hash(command.password);
    const rawVerificationToken = command.verificationTokenId ?? randomUUID();

    const user = new User({
      id: randomUUID(),
      email,
      passwordHash,
      firstName: command.firstName.trim(),
      lastName: command.lastName.trim(),
      role: command.role ?? 'member',
      isVerified: false,
      twoFactorEnabled: false,
      passwordChangedAt: new Date(),
      failedLoginAttempts: 0,
      lockUntil: null,
    });
    user.setVerificationToken(rawVerificationToken);

    await this.userRepository.save(user);

    if (this.mailSender && command.verificationUrl) {
      const safeFirstName = escapeHtml(user.firstName);
      const safeUrl = escapeHtml(command.verificationUrl);
      await this.mailSender.sendMail({
        to: user.email.getValue(),
        subject: 'Confirmez votre adresse email Homee-z',
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
            <h2 style="color: #111827;">Bienvenue ${safeFirstName},</h2>
            <p style="color: #374151; font-size: 16px;">Merci d'avoir créé votre compte Homee-z. Cliquez sur le bouton ci-dessous pour confirmer votre adresse email :</p>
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

    return {
      id: user.id,
      email: user.email.getValue(),
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      isVerified: user.isVerified,
    };
  }
}
