import { randomUUID } from 'crypto';
import { User, UserRole } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { IAuthMailer } from '../services/auth-mailer.interface';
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
    private readonly authMailer?: IAuthMailer,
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

    if (this.authMailer && command.verificationUrl) {
      await this.authMailer.sendEmailVerification({
        to: user.email.getValue(),
        firstName: user.firstName,
        verificationUrl: command.verificationUrl,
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
