import { NotificationPreferencesInMemoryRepository } from '../../../infrastructure/repositories/in-memory/notification-preferences.in-memory.repository';
import {
  GetNotificationPreferencesUsecase,
  UpdateNotificationPreferencesUsecase,
} from './notification-preferences.usecase';

describe('Notification preferences use cases', () => {
  let repo: NotificationPreferencesInMemoryRepository;

  beforeEach(() => {
    repo = new NotificationPreferencesInMemoryRepository();
  });

  it('returns the defaults when nothing is stored', async () => {
    const prefs = await new GetNotificationPreferencesUsecase(repo).execute(
      'u1',
    );
    expect(prefs).toEqual({
      weeklySummary: true,
      pushEnabled: false,
      choreReminders: true,
    });
  });

  it('only changes the given preferences and keeps them', async () => {
    await new UpdateNotificationPreferencesUsecase(repo).execute('u1', {
      pushEnabled: true,
    });
    const updated = await new UpdateNotificationPreferencesUsecase(
      repo,
    ).execute('u1', { weeklySummary: false });

    expect(updated).toEqual({
      weeklySummary: false,
      pushEnabled: true,
      choreReminders: true,
    });
    expect(
      await new GetNotificationPreferencesUsecase(repo).execute('u1'),
    ).toEqual(updated);
  });

  it('keeps the preferences of each user separate', async () => {
    await new UpdateNotificationPreferencesUsecase(repo).execute('u1', {
      choreReminders: false,
    });
    const other = await new GetNotificationPreferencesUsecase(repo).execute(
      'u2',
    );
    expect(other.choreReminders).toBe(true);
  });
});
