import { NotifyUserUsecase } from '../../application/usecases/notifications/notify-user.usecase';
import { PushReminderNotifier } from './push-reminder-notifier';

describe('PushReminderNotifier', () => {
  const notification = {
    reminderId: 'r1',
    householdId: 'h1',
    title: 'Sortir les poubelles',
    recipientIds: ['alice', 'bob'],
  };

  let execute: jest.Mock;
  let notifier: PushReminderNotifier;

  beforeEach(() => {
    execute = jest.fn().mockResolvedValue(undefined);
    notifier = new PushReminderNotifier({
      execute,
    } as unknown as NotifyUserUsecase);
  });

  it('notifies every recipient with the reminder title', async () => {
    await notifier.notify(notification);

    expect(execute).toHaveBeenCalledTimes(2);
    expect(execute).toHaveBeenCalledWith({
      userId: 'alice',
      payload: { title: 'Rappel', body: 'Sortir les poubelles', url: '/rappels' },
    });
    expect(execute).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 'bob' }),
    );
  });

  it('does not send a mail', async () => {
    await notifier.notify(notification);

    for (const [command] of execute.mock.calls) {
      expect(command.mail).toBeUndefined();
    }
  });

  it('still notifies the others when one recipient fails, then reports the failure', async () => {
    execute.mockRejectedValueOnce(new Error('push down'));

    await expect(notifier.notify(notification)).rejects.toThrow(
      '1/2 envoi(s) en échec',
    );
    expect(execute).toHaveBeenCalledTimes(2);
  });
});
