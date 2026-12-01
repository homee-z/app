import { escapeHtml } from '../../domain/utils/html-escape';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IMailSender } from '../services/mail-sender.interface';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import {
  InvalidTwoFactorCodeException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

export interface EnableTwoFactorCommand {
  userId: string;
  code: string;
}

export class EnableTwoFactorUseCase {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly twoFactorService: ITwoFactorService,
    private readonly mailSender?: IMailSender,
  ) {}

  public async execute(command: EnableTwoFactorCommand): Promise<void> {
    const user = await this.userRepository.findById(command.userId);
    if (!user) {
      throw new UserNotFoundException(command.userId);
    }

    const pendingSecret = user.getPendingTwoFactorSecret();
    if (!pendingSecret) {
      throw new InvalidTwoFactorCodeException();
    }

    const isValid = this.twoFactorService.verifyToken(
      command.code,
      pendingSecret,
    );

    if (!isValid) {
      throw new InvalidTwoFactorCodeException();
    }

    user.enableTwoFactor(pendingSecret);
    await this.userRepository.update(user);

    if (this.mailSender) {
      await this.mailSender.sendMail({
        to: user.email.getValue(),
        subject: 'Alerte sécurité : Double authentification activée',
        html: `<p>Bonjour ${escapeHtml(user.firstName)},</p><p>La double authentification a été activée sur votre compte Homee-z.</p>`,
      });
    }
  }
}
