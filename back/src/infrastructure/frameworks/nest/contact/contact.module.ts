import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthModule } from '../auth/auth.module';
import {
  IMailSender,
  MAIL_SENDER,
} from '../../../../application/services/mail-sender.interface';
import { SendContactMessageUseCase } from '../../../../application/usecases/contact/send-contact-message.usecase';
import { ContactController } from './contact.controller';

@Module({
  imports: [AuthModule],
  controllers: [ContactController],
  providers: [
    {
      provide: SendContactMessageUseCase,
      inject: [MAIL_SENDER, ConfigService],
      useFactory: (mailSender: IMailSender, config: ConfigService) =>
        new SendContactMessageUseCase(
          mailSender,
          config.get<string>('CONTACT_EMAIL') || 'contact@home-ez.app',
        ),
    },
  ],
})
export class ContactModule {}

