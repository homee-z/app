import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { DispatchDueRemindersUseCase } from '../../../../application/usecases/reminders/dispatch-due-reminders.usecase';

export const REMINDER_TICK_MS = 60_000;

// Vérifie chaque minute les rappels arrivés à échéance.
// Une seule instance du back tourne en prod : pas besoin de verrou entre serveurs.
@Injectable()
export class ReminderScheduler
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(ReminderScheduler.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly dispatch: DispatchDueRemindersUseCase) {}

  onApplicationBootstrap(): void {
    if (process.env.NODE_ENV === 'test') return;
    this.timer = setInterval(() => void this.tick(), REMINDER_TICK_MS);
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async tick(): Promise<void> {
    // Si un passage dure plus d'une minute, le suivant est sauté (pas de double envoi).
    if (this.running) return;
    this.running = true;
    try {
      const { sent, failed } = await this.dispatch.execute();
      if (sent || failed) {
        this.logger.log(`Rappels envoyés : ${sent}, en échec : ${failed}`);
      }
    } catch (error) {
      this.logger.error('Échec du passage des rappels', error as Error);
    } finally {
      this.running = false;
    }
  }
}
