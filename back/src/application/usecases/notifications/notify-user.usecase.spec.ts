import { NotifyUserUsecase } from './notify-user.usecase';
import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import { IUserRepository } from '../../repositories/user.repository.interface';
import { IMailSender } from '../../services/mail-sender.interface';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { User } from '../../../domain/entities/user.entity';
import { SendPushNotificationUsecase } from '../users/send-push-notification.usecase';

describe('NotifyUserUsecase', () => {
  let preferencesRepository: NotificationPreferencesRepositoryInterface;
  let sendPushNotification: { execute: jest.Mock };
  let userRepository: IUserRepository;
  let mailSender: IMailSender;
  let useCase: NotifyUserUsecase;

  const fakeUser = {
    email: { value: 'user1@example.com' },
  } as unknown as User;

  beforeEach(() => {
    preferencesRepository = {
      findByUser: jest.fn(),
      save: jest.fn(),
    };

    sendPushNotification = {
      execute: jest.fn().mockResolvedValue({ configured: true, sent: 1, removed: 0 }),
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
      sendPushNotification as unknown as SendPushNotificationUsecase,
      userRepository,
      mailSender,
    );
  });

  it('delegates the push to SendPushNotificationUsecase when there is no chore gate', async () => {
    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
    });

    expect(sendPushNotification.execute).toHaveBeenCalledWith('user-1', {
      title: 'Titre',
      body: 'Message',
    });
    expect(preferencesRepository.findByUser).not.toHaveBeenCalled();
  });

  it('sends the push when requireChoreReminders is true and choreReminders is enabled', async () => {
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
      payload: { title: 'Corvée', body: 'Message' },
      requireChoreReminders: true,
    });

    expect(sendPushNotification.execute).toHaveBeenCalledTimes(1);
  });

  it('does not send the push when requireChoreReminders is true and choreReminders is disabled', async () => {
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

    expect(sendPushNotification.execute).not.toHaveBeenCalled();
  });

  it('uses defaults (choreReminders enabled) when the user has no saved preferences', async () => {
    (preferencesRepository.findByUser as jest.Mock).mockResolvedValue(null);

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Corvée', body: 'Message' },
      requireChoreReminders: true,
    });

    expect(sendPushNotification.execute).toHaveBeenCalledTimes(1);
  });

  it('does not send an email when no mail content is provided', async () => {
    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
    });

    expect(mailSender.sendMail).not.toHaveBeenCalled();
  });

  it('sends an email to the user when mail content is provided', async () => {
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
    (mailSender.sendMail as jest.Mock).mockRejectedValue(new Error('smtp down'));

    await expect(
      useCase.execute({
        userId: 'user-1',
        payload: { title: 'Titre', body: 'Message' },
        mail: { subject: 'Sujet', html: '<p>Contenu</p>' },
      }),
    ).resolves.toBeUndefined();
  });

  it('does not send an email when the user cannot be found', async () => {
    (userRepository.findById as jest.Mock).mockResolvedValue(null);

    await useCase.execute({
      userId: 'user-1',
      payload: { title: 'Titre', body: 'Message' },
      mail: { subject: 'Sujet', html: '<p>Contenu</p>' },
    });

    expect(mailSender.sendMail).not.toHaveBeenCalled();
  });
});