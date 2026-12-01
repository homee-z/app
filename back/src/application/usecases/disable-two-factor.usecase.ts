import { IUserRepository } from '../repositories/user.repository.interface';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import {
  InvalidTwoFactorCodeException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface DisableTwoFactorCommand {
  userId: string;
  code: string;
}

export class DisableTwoFactorUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly twoFactorService: ITwoFactorService,
  ) {}

  public async execute(command: DisableTwoFactorCommand): Promise<void> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) {
      throw new UserNotFoundException(command.userId);
    }

    const secret = user.getTwoFactorSecret();
    if (!user.twoFactorEnabled || !secret) {
      return;
    }

    const isValid = this.twoFactorService.verifyToken(command.code, secret);

    if (!isValid) {
      throw new InvalidTwoFactorCodeException();
    }

    user.disableTwoFactor();
    await this.userRepository.update(user);
  }
}
