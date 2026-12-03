import { IUserRepository } from '../repositories/user.repository.interface';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import { UserNotFoundException } from '../exceptions/auth.exceptions';

export interface GenerateTwoFactorResult {
  secret: string;
  qrCodeUrl: string;
}

export class GenerateTwoFactorUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly twoFactorService: ITwoFactorService,
  ) {}

  public async execute(userId: string): Promise<GenerateTwoFactorResult> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UserNotFoundException(userId);
    }

    const secret = this.twoFactorService.generateSecret();
    user.setPendingTwoFactorSecret(secret);
    await this.userRepository.update(user);

    const qrCodeUrl = await this.twoFactorService.generateQrCodeDataUrl(
      user.email.getValue(),
      'Homee-z',
      secret,
    );

    return {
      secret,
      qrCodeUrl,
    };
  }
}
