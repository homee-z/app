import { Logger } from '@nestjs/common';
import {
  ReminderNotification,
  ReminderNotifierInterface,
} from '../../application/services/reminder-notifier.interface';

// Notifier provisoire : trace l'envoi dans les logs.
// À remplacer par un adaptateur vers le NotifyUserUsecase de Dane (push + mail) une fois sa PR mergée.
export class LogReminderNotifier implements ReminderNotifierInterface {
  private readonly logger = new Logger('Reminders');

  async notify(notification: ReminderNotification): Promise<void> {
    this.logger.log(
      `Rappel ${notification.reminderId} « ${notification.title} » pour ${notification.recipientIds.length} destinataire(s)`,
    );
  }
}
