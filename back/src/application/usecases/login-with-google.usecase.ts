import { randomBytes, randomUUID } from 'crypto';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { AccountLockedException } from '../exceptions/auth.exceptions';

export interface LoginWithGoogleCommand {
  googleId?: string;
  email: string;
  firstName: string;
  lastName: string;
  avatarUrl?: string | null;
}

export interface LoginWithGoogleResult {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  householdId: string | null;
  requiresTwoFactor: boolean;
}

export class LoginWithGoogleUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
  ) {}

  public async execute(
    command: LoginWithGoogleCommand,
  ): Promise<LoginWithGoogleResult> {
    const email = new Email(command.email);
    let user =
      command.googleId && this.userRepository.findByGoogleId
        ? await this.userRepository.findByGoogleId(command.googleId)
        : null;

    if (!user) {
      user = await this.userRepository.findByEmail(email);
    }

    if (user) {
      if (user.isLocked()) {
        const minutesRemaining = Math.ceil(
          (user.lockUntil!.getTime() - Date.now()) / (60 * 1000),
        );
        throw new AccountLockedException(
          minutesRemaining > 0 ? minutesRemaining : 1,
        );
      }

      if (command.googleId) {
        user.linkGoogleAccount(command.googleId, command.avatarUrl);
      } else if (command.avatarUrl && !user.avatarUrl) {
        user.avatarUrl = command.avatarUrl;
      }

      if (!user.isVerified) {
        // Protection contre la pré-prise de compte : on réinitialise tout secret non vérifié
        // (mot de passe, 2FA, tokens) avant d'attribuer le compte au propriétaire Google vérifié.
        const resetPassword = randomBytes(32).toString('hex') + 'A1!';
        const resetHash = await this.passwordHasher.hash(resetPassword);
        user.updatePassword(resetHash, false);
        user.disableTwoFactor();
        user.magicLinkTokenHash = null;
        user.passwordResetTokenHash = null;
        user.verifyEmail();
      }

      if (!user.twoFactorEnabled) {
        user.recordSuccessfulLogin();
      }
      await this.userRepository.update(user);
    } else {
      const randomPassword = randomBytes(32).toString('hex') + 'A1!';
      const passwordHash = await this.passwordHasher.hash(randomPassword);

      user = new User({
        id: randomUUID(),
        email,
        passwordHash,
        firstName: command.firstName.trim() || 'Utilisateur',
        lastName: command.lastName.trim() || '',
        role: 'member',
        avatarUrl: command.avatarUrl ?? null,
        isVerified: true,
        twoFactorEnabled: false,
        googleId: command.googleId ?? null,
        hasPassword: false,
        passwordChangedAt: new Date(),
        failedLoginAttempts: 0,
        lockUntil: null,
      });

      await this.userRepository.save(user);
    }

    return {
      userId: user.id,
      email: user.email.getValue(),
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      householdId: user.householdId ?? null,
      requiresTwoFactor: user.twoFactorEnabled,
    };
  }
}

