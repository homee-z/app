import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnApplicationShutdown,
} from '@nestjs/common';
import { PurgeUnverifiedUsersUseCase } from '../../../../application/usecases/purge-unverified-users.usecase';

export const UNVERIFIED_CLEANUP_INTERVAL_MS = 6 * 60 * 60 * 1000;

@Injectable()
export class UnverifiedUsersCleanupScheduler
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(UnverifiedUsersCleanupScheduler.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly purgeUseCase: PurgeUnverifiedUsersUseCase) {}

  onApplicationBootstrap(): void {
    if (process.env.NODE_ENV === 'test') return;
    void this.tick();
    this.timer = setInterval(
      () => void this.tick(),
      UNVERIFIED_CLEANUP_INTERVAL_MS,
    );
    this.timer.unref();
  }

  onApplicationShutdown(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  async tick(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      const deletedCount = await this.purgeUseCase.execute();
      if (deletedCount > 0) {
        this.logger.log(
          `Purge CNIL : ${deletedCount} compte(s) non vérifié(s) expiré(s) supprimé(s)`,
        );
      }
    } catch (error) {
      this.logger.error(
        'Échec de la purge des comptes non vérifiés',
        error as Error,
      );
    } finally {
      this.running = false;
    }
  }
}

