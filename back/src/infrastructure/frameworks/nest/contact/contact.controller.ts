import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SendContactMessageUseCase } from '../../../../application/usecases/contact/send-contact-message.usecase';
import { ContactMessageDto } from './contact.dto';

@Controller('contact')
export class ContactController {
  constructor(
    private readonly sendContactMessageUseCase: SendContactMessageUseCase,
  ) {}

  @Post()
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async sendMessage(@Body() dto: ContactMessageDto) {
    // Si le champ honeypot est rempli, on ignore silencieusement l'envoi (bot).
    if (dto.website?.trim()) {
      return { message: 'Message envoyé avec succès.' };
    }

    await this.sendContactMessageUseCase.execute({
      name: dto.name,
      email: dto.email,
      subject: dto.subject,
      message: dto.message,
    });

    return { message: 'Message envoyé avec succès.' };
  }
}

