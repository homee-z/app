import { NotifyUserUsecase } from './notify-user.usecase';
import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import { PushSubscriptionRepositoryInterface } from '../../repositories/push-subscription.repository.interface';
import { IUserRepository } from '../../repositories/user.repository.interface';
import { IPushSender } from '../../services/push-sender.interface';
import { IMailSender } from '../../services/mail-sender.interface';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { PushSubscription } from '../../../domain/entities/push-subscription.entity';
import { User } from '../../../domain/entities/user.entity';

describe('NotifyUserUsecase', () => {
  let preferencesRepository: NotificationPreferencesRepositoryInterface;
  let pushSubscriptionRepository: PushSubscriptionRepositoryInterface;
  let pushSender: IPushSender;
  let userRepository: IUserRepository;
  let mailSender: IMailSender;
  let useCase: NotifyUserUsecase;

  const subscription = new PushSubscription({
    id: 'sub-1',
    userId: 'user-1',
    endpoint: 'https://push.example.com/abc',
    p256dh: 'p256dh-key',
    auth: 'auth-key',
  });

  const fakeUser = {
    email: { value: 'user1@example.com' },
  } as unknown as User;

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

    userRepository = {
      findById: jest.fn().mockResolvedValue(fakeUser),
      findByEmail: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };

    mailSender = {
      sendMail: jest.fn().mockResolvedValue(undefined),
    };

    useCase = new NotifyUserUsecase(
      preferencesRepository,
      pushSubscriptionRepository,
      pushSender,
      userRepository,
      mailSender,
    );
  });

  it('does not send push when the user has no saved preferences (push disabled by default)', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(null);

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
    });

    expect(pushSender.send).not.toHaveBeenCalled();
  });

  it('does not send push when pushEnabled is false', async () => {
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

  it('sends push to every subscription of the user when pushEnabled is true', async () => {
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

  it('does not send a chore-gated push when choreReminders is false', async () => {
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

  it('does not throw when a push subscription fails to receive the push', async () => {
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

  it('does not send an email when no mail content is provided', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(null);

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
    });

    expect(mailSender.sendMail).not.toHaveBeenCalled();
  });

  it('sends an email to the user when mail content is provided, regardless of push preferences', async () => {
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
      mail: { subject: 'Sujet', html: '<p>Contenu</p>' },
    });

    expect(mailSender.sendMail).toHaveBeenCalledWith({
      to: 'user1@example.com',
      subject: 'Sujet',
      html: '<p>Contenu</p>',
    });
  });

  it('does not throw when sending the email fails', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(null);
    (mailSender.sendMail as jest.Mock).mockRejectedValue(
      new Error('smtp down'),
    );

    await expect(
      useCase.execute({
        userId: 'user-1',
        payload: { title: 'Titre', body: 'Message' },
        mail: { subject: 'Sujet', html: '<p>Contenu</p>' },
      }),
    ).resolves.toBeUndefined();
  });

  it('does not send an email when the user cannot be found', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(null);
    (userRepository.findById as jest.Mock).mockResolvedValue(null);

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
      mail: { subject: 'Sujet', html: '<p>Contenu</p>' },
    });

    expect(mailSender.sendMail).not.toHaveBeenCalled();
  });
});