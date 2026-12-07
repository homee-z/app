import { escapeHtml } from '../../../domain/utils/html-escape';
import { IMailSender } from '../../services/mail-sender.interface';

export interface SendContactMessageCommand {
  name: string;
  email: string;
  subject: string;
  message: string;
}

const DEFAULT_CONTACT_RECIPIENT = 'contact@home-ez.app';

/**
 * Formats and delivers a public contact form message to the Homee-z inbox.
 */
export class SendContactMessageUseCase {
  constructor(
    private readonly mailSender: IMailSender,
    private readonly recipient: string = DEFAULT_CONTACT_RECIPIENT,
  ) {}

  public async execute(command: SendContactMessageCommand): Promise<void> {
    const safeName = escapeHtml(command.name.trim());
    const safeEmail = escapeHtml(command.email.trim());
    const safeSubject = escapeHtml(command.subject.trim());
    const safeMessage = escapeHtml(command.message.trim()).replaceAll(
      '\n',
      '<br />',
    );

    await this.mailSender.sendMail({
      to: this.recipient,
      subject: `[Homee'z Contact] ${command.subject.trim()} — ${command.name.trim()}`,
      html: `
        <h2>Nouveau message de contact</h2>
        <p><strong>Nom :</strong> ${safeName}</p>
        <p><strong>Email :</strong> ${safeEmail}</p>
        <p><strong>Sujet :</strong> ${safeSubject}</p>
        <hr />
        <p>${safeMessage}</p>
      `.trim(),
    });
  }
}

