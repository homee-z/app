import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { NotificationPreferencesRepositoryInterface } from '../../../application/repositories/notification-preferences.repository.interface';

const clone = (p: NotificationPreferences) =>
  new NotificationPreferences({
    userId: p.userId,
    weeklySummary: p.weeklySummary,
    pushEnabled: p.pushEnabled,
    choreReminders: p.choreReminders,
  });

export class NotificationPreferencesInMemoryRepository implements NotificationPreferencesRepositoryInterface {
  private readonly items = new Map<string, NotificationPreferences>();

  async findByUser(userId: string) {
    const found = this.items.get(userId);
    return found ? clone(found) : null;
  }

  async save(preferences: NotificationPreferences) {
    this.items.set(preferences.userId, clone(preferences));
  }
}
