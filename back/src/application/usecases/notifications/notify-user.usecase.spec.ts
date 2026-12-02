import { NotifyUserUsecase } from './notify-user.usecase';
import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import { PushSubscriptionRepositoryInterface } from '../../repositories/push-subscription.repository.interface';
import { IPushSender } from '../../services/push-sender.interface';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { PushSubscription } from '../../../domain/entities/push-subscription.entity';

describe('NotifyUserUsecase', () => {
  let preferencesRepository: NotificationPreferencesRepositoryInterface;
  let pushSubscriptionRepository: PushSubscriptionRepositoryInterface;
  let pushSender: IPushSender;
  let useCase: NotifyUserUsecase;

  const subscription = new PushSubscription({
    id: 'sub-1',
    userId: 'user-1',
    endpoint: 'https://push.example.com/abc',
    p256dh: 'p256dh-key',
    auth: 'auth-key',
  });

  beforeEach(() => {
    preferencesRepository = {
      findByUser: jest.fn(),
      save: jest.fn(),
    };

    pushSubscriptionRepository = {
      findByEndpoint: jest.fn(),
      findByUser: jest.fn().mockResolvedValue([subscription]),
      save: jest.fn(),
      delete: jest.fn(),
    };

    pushSender = {
      send: jest.fn().mockResolvedValue(undefined),
    };

    useCase = new NotifyUserUsecase(
      preferencesRepository,
      pushSubscriptionRepository,
      pushSender,
    );
  });

  it('does not send anything when the user has no saved preferences (push disabled by default)', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(null);

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
    });

    expect(pushSender.send).not.toHaveBeenCalled();
  });

  it('does not send anything when pushEnabled is false', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(
      new NotificationPreferences({
        userId: 'user-1',
        weeklySummary: true,
        pushEnabled: false,
        choreReminders: true,
      }),
    );

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
    });

    expect(pushSender.send).not.toHaveBeenCalled();
  });

  it('sends to every subscription of the user when pushEnabled is true', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(
      new NotificationPreferences({
        userId: 'user-1',
        weeklySummary: true,
        pushEnabled: true,
        choreReminders: true,
      }),
    );

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
    });

    expect(pushSender.send).toHaveBeenCalledTimes(1);
    expect(pushSender.send).toHaveBeenCalledWith(
      subscription,
      expect.objectContaining({ title: 'Titre', body: 'Message' }),
    );
  });

  it('does not send a chore-gated notification when choreReminders is false', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(
      new NotificationPreferences({
        userId: 'user-1',
        weeklySummary: true,
        pushEnabled: true,
        choreReminders: false,
      }),
    );

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Corvée', body: 'Message' },
      requireChoreReminders: true,
    });

    expect(pushSender.send).not.toHaveBeenCalled();
  });

  it('does not throw when a subscription fails to receive the push', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(
      new NotificationPreferences({
        userId: 'user-1',
        weeklySummary: true,
        pushEnabled: true,
        choreReminders: true,
      }),
    );
    (pushSender.send as jest.Mock).mockRejectedValue(new Error('gone'));

    await expect(
      useCase.execute({
        userId: 'user-1',
        payload: { title: 'Titre', body: 'Message' },
      }),
    ).resolves.toBeUndefined();
  });
});