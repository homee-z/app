import { Logger } from '@nestjs/common';
import {
  ReminderNotification,
  ReminderNotifierInterface,
} from '../../application/services/reminder-notifier.interface';
import { NotifyUserUsecase } from '../../application/usecases/notifications/notify-user.usecase';

// Envoie un rappel arrivé à échéance à chaque destinataire, via le NotifyUserUsecase
// (push ; la préférence « Notifications push » de chacun est respectée).
// Pas de mail : un rappel peut se répéter tous les jours.
export class PushReminderNotifier implements ReminderNotifierInterface {
  private readonly logger = new Logger('Reminders');

  constructor(private readonly notifyUser: NotifyUserUsecase) {}

  async notify(notification: ReminderNotification): Promise<void> {
    const results = await Promise.allSettled(
      notification.recipientIds.map((userId) =>
        this.notifyUser.execute({
          userId,
          payload: {
            title: 'Rappel',
            body: notification.title,
            url: '/rappels',
          },
        }),
      ),
    );

    const failed = results.filter((r) => r.status === 'rejected').length;
    if (failed > 0) {
      // Les autres destinataires ont bien été prévenus ; l'erreur sert au compteur du planificateur.
      throw new Error(
        `Rappel ${notification.reminderId} : ${failed}/${results.length} envoi(s) en échec`,
      );
    }

    this.logger.log(
      `Rappel ${notification.reminderId} « ${notification.title} » envoyé à ${results.length} destinataire(s)`,
    );
  }
}
