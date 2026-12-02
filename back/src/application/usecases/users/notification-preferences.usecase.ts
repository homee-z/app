import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import {
  NotificationPreferences,
  NotificationPreferencesChanges,
} from '../../../domain/entities/notification-preferences.entity';

export interface NotificationPreferencesView {
  weeklySummary: boolean;
  pushEnabled: boolean;
  choreReminders: boolean;
}

const toView = (p: NotificationPreferences): NotificationPreferencesView => ({
  weeklySummary: p.weeklySummary,
  pushEnabled: p.pushEnabled,
  choreReminders: p.choreReminders,
});

export class GetNotificationPreferencesUsecase {
  constructor(
    private readonly preferences: NotificationPreferencesRepositoryInterface,
  ) {}

  async execute(userId: string): Promise<NotificationPreferencesView> {
    const stored = await this.preferences.findByUser(userId);
    return toView(stored ?? NotificationPreferences.defaults(userId));
  }
}

export class UpdateNotificationPreferencesUsecase {
  constructor(
    private readonly preferences: NotificationPreferencesRepositoryInterface,
  ) {}

  async execute(
    userId: string,
    changes: NotificationPreferencesChanges,
  ): Promise<NotificationPreferencesView> {
    const current =
      (await this.preferences.findByUser(userId)) ??
      NotificationPreferences.defaults(userId);
    current.apply(changes);
    await this.preferences.save(current);
    return toView(current);
  }
}
