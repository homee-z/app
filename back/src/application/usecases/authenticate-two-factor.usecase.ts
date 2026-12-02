import { IUserRepository } from '../repositories/user.repository.interface';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import {
  AccountLockedException,
  InvalidTwoFactorCodeException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface AuthenticateTwoFactorCommand {
  userId: string;
  code: string;
}

export interface AuthenticateTwoFactorResult {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  householdId: string | null;
  isPasswordExpired: boolean;
}

export class AuthenticateTwoFactorUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly twoFactorService: ITwoFactorService,
  ) {}

  public async execute(
    command: AuthenticateTwoFactorCommand,
  ): Promise<AuthenticateTwoFactorResult> {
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

    const secret = user.getTwoFactorSecret();
    if (!user.twoFactorEnabled || !secret) {
      throw new InvalidTwoFactorCodeException();
    }

    const isValid = this.twoFactorService.verifyToken(command.code, secret);

    if (!isValid) {
      user.recordFailedLogin();
      await this.userRepository.update(user);
      throw new InvalidTwoFactorCodeException();
    }

    user.recordSuccessfulLogin();
    await this.userRepository.update(user);

    return {
      userId: user.id,
      email: user.email.getValue(),
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      householdId: user.householdId ?? null,
      isPasswordExpired: user.isPasswordExpired(60),
    };
  }
}
