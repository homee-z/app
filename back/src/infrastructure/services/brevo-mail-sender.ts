import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  IMailSender,
  SendMailOptions,
} from '../../application/services/mail-sender.interface';

const BREVO_SMTP_EMAIL_ENDPOINT = 'https://api.brevo.com/v3/smtp/email';
const DEFAULT_SENDER = 'Homee-z <noreply@home-ez.app>';
const REQUEST_TIMEOUT_MS = 10_000;

interface BrevoSender {
  name?: string;
  email: string;
}

/**
 * Parses a standard "Name <email@domain>" or plain "email@domain" MAIL_FROM
 * value into the sender object expected by Brevo's transactional email API.
 */
export function parseBrevoSender(rawFrom?: string): BrevoSender {
  const value = rawFrom?.trim() || DEFAULT_SENDER;
  const match = value.match(/^(?:"?([^"]*?)"?\s*)?<([^>]+)>$/);
  if (match) {
    const name = match[1]?.trim();
    const email = match[2].trim();
    return name ? { name, email } : { email };
  }
  return { name: 'Homee-z', email: value };
}

@Injectable()
export class BrevoMailSender implements IMailSender {
  private readonly logger = new Logger(BrevoMailSender.name);
  private readonly apiKey: string;
  private readonly sender: BrevoSender;

  constructor(private readonly config: ConfigService) {
    const apiKey = this.config.get<string>('BREVO_API_KEY')?.trim();
    if (!apiKey) {
      throw new Error('BREVO_API_KEY is required when using BrevoMailSender');
    }
    this.apiKey = apiKey;
    this.sender = parseBrevoSender(this.config.get<string>('MAIL_FROM'));
    this.logger.log(
      `📬 Service email Brevo API configuré (expéditeur : ${this.sender.email})`,
    );
  }

  async sendMail(options: SendMailOptions): Promise<void> {
    const response = await fetch(BREVO_SMTP_EMAIL_ENDPOINT, {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': this.apiKey,
      },
      body: JSON.stringify({
        sender: this.sender,
        to: [{ email: options.to }],
        subject: options.subject,
        htmlContent: options.html,
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      this.logger.error(
        `Échec d'envoi Brevo (${response.status} ${response.statusText})${errorBody ? `: ${errorBody}` : ''}`,
      );
      throw new Error(
        `Brevo email delivery failed with status ${response.status}`,
      );
    }
  }
}

