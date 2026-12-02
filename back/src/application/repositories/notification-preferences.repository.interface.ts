import { NotificationPreferences } from '../../domain/entities/notification-preferences.entity';

export const NOTIFICATION_PREFERENCES_REPOSITORY = Symbol(
  'NOTIFICATION_PREFERENCES_REPOSITORY',
);

export interface NotificationPreferencesRepositoryInterface {
  findByUser(userId: string): Promise<NotificationPreferences | null>;
  save(preferences: NotificationPreferences): Promise<void>;
}
