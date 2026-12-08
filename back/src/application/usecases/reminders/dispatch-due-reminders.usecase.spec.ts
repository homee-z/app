import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import {
  ReminderEntity,
  ReminderRecurrence,
} from '../../../domain/entities/reminder.entity';
import { HouseholdMemberInMemoryRepository } from '../../../infrastructure/repositories/in-memory/household-member.in-memory.repository';
import { ReminderInMemoryRepository } from '../../../infrastructure/repositories/in-memory/reminder.in-memory.repository';
import {
  ReminderNotification,
  ReminderNotifierInterface,
} from '../../services/reminder-notifier.interface';
import { DispatchDueRemindersUseCase } from './dispatch-due-reminders.usecase';

const NOW = new Date('2026-12-08T19:00:30Z');

const reminder = (
  id: string,
  remindAt: string,
  recurrence: ReminderRecurrence = 'none',
  recipientIds = ['alice'],
) =>
  new ReminderEntity({
    id,
    householdId: 'household-1',
    createdById: 'alice',
    title: `Rappel ${id}`,
    remindAt: new Date(remindAt),
    recurrence,
    recipientIds,
  });

describe('DispatchDueRemindersUseCase', () => {
  let reminders: ReminderInMemoryRepository;
  let members: HouseholdMemberInMemoryRepository;
  let sent: ReminderNotification[];
  let notifier: ReminderNotifierInterface;
  let useCase: DispatchDueRemindersUseCase;

  beforeEach(async () => {
    reminders = new ReminderInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    sent = [];
    notifier = { notify: jest.fn(async (n) => void sent.push(n)) };
    useCase = new DispatchDueRemindersUseCase(
      reminders,
      members,
      notifier,
      () => NOW,
    );

    for (const userId of ['alice', 'bob']) {
      await members.save(
        new HouseholdMember({
          id: `m-${userId}`,
          userId,
          householdId: 'household-1',
          role: 'member',
          status: 'active',
        }),
      );
    }
  });

  it('sends only the reminders whose date has passed', async () => {
    await reminders.save(reminder('due', '2026-12-08T19:00:00Z'));
    await reminders.save(reminder('later', '2026-12-08T19:05:00Z'));

    const result = await useCase.execute();

    expect(result).toEqual({ sent: 1, failed: 0 });
    expect(sent.map((n) => n.reminderId)).toEqual(['due']);
    expect(sent[0]).toMatchObject({
      title: 'Rappel due',
      recipientIds: ['alice'],
    });
  });

  it('sends early when the reminder asks to be notified ahead', async () => {
    const early = reminder('early', '2026-12-08T20:00:00Z');
    early.update({ notifyBeforeMinutes: 60 });
    await reminders.save(early);

    expect(await useCase.execute()).toEqual({ sent: 1, failed: 0 });
  });

  it('does not send a paused reminder', async () => {
    const paused = reminder('paused', '2026-12-08T19:00:00Z');
    paused.update({ isPaused: true });
    await reminders.save(paused);

    expect(await useCase.execute()).toEqual({ sent: 0, failed: 0 });
  });

  it('completes a one-time reminder so it is not sent twice', async () => {
    await reminders.save(reminder('once', '2026-12-08T19:00:00Z'));

    await useCase.execute();
    await useCase.execute();

    expect(sent).toHaveLength(1);
    const stored = await reminders.findById('once');
    expect(stored?.isCompleted).toBe(true);
    expect(stored?.lastSentAt).toEqual(NOW);
  });

  it('reschedules a recurring reminder', async () => {
    await reminders.save(reminder('weekly', '2026-12-08T19:00:00Z', 'weekly'));

    await useCase.execute();

    const stored = await reminders.findById('weekly');
    expect(stored?.isCompleted).toBe(false);
    expect(stored?.remindAt).toEqual(new Date('2026-12-15T19:00:00Z'));
  });

  it('skips recipients who left the household', async () => {
    await reminders.save(
      reminder('mixed', '2026-12-08T19:00:00Z', 'none', ['alice', 'gone']),
    );
    await reminders.save(
      reminder('nobody', '2026-12-08T19:00:00Z', 'none', ['gone']),
    );

    const result = await useCase.execute();

    expect(result.sent).toBe(1);
    expect(sent[0].recipientIds).toEqual(['alice']);
    expect((await reminders.findById('nobody'))?.isCompleted).toBe(true);
  });

  it('skips recipients who became guests', async () => {
    await members.save(
      new HouseholdMember({
        id: 'm-bob',
        userId: 'bob',
        householdId: 'household-1',
        role: 'guest',
        status: 'active',
      }),
    );
    await reminders.save(
      reminder('both', '2026-12-08T19:00:00Z', 'none', ['alice', 'bob']),
    );

    await useCase.execute();

    expect(sent[0].recipientIds).toEqual(['alice']);
  });

  it('keeps going when one notification fails, without retrying it', async () => {
    (notifier.notify as jest.Mock)
      .mockRejectedValueOnce(new Error('push down'))
      .mockImplementation(async (n: ReminderNotification) => void sent.push(n));
    await reminders.save(reminder('first', '2026-12-08T18:00:00Z'));
    await reminders.save(reminder('second', '2026-12-08T19:00:00Z'));

    const result = await useCase.execute();

    expect(result).toEqual({ sent: 1, failed: 1 });
    expect(sent.map((n) => n.reminderId)).toEqual(['second']);
    expect((await reminders.findById('first'))?.isCompleted).toBe(true);
  });
});
