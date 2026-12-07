import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { InvalidReminderException } from '../../../domain/entities/reminder.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { HouseholdMemberInMemoryRepository } from '../../../infrastructure/repositories/in-memory/household-member.in-memory.repository';
import { ReminderInMemoryRepository } from '../../../infrastructure/repositories/in-memory/reminder.in-memory.repository';
import { CreateReminderUseCase } from './create-reminder.usecase';
import { DeleteReminderUseCase } from './delete-reminder.usecase';
import { ListRemindersUseCase } from './list-reminders.usecase';
import { UpdateReminderUseCase } from './update-reminder.usecase';

const HOUSEHOLD = 'household-1';
const NOW = new Date('2026-12-05T10:00:00Z');
const LATER = new Date('2026-12-08T19:00:00Z');

const member = (
  userId: string,
  role: 'admin' | 'member' | 'guest' = 'member',
  status: 'active' | 'pending' = 'active',
  householdId = HOUSEHOLD,
) =>
  new HouseholdMember({
    id: `m-${userId}-${householdId}`,
    userId,
    householdId,
    role,
    status,
  });

describe('Reminders use cases', () => {
  let reminders: ReminderInMemoryRepository;
  let members: HouseholdMemberInMemoryRepository;
  let create: CreateReminderUseCase;
  let update: UpdateReminderUseCase;
  let remove: DeleteReminderUseCase;
  let list: ListRemindersUseCase;
  const clock = () => NOW;

  beforeEach(async () => {
    reminders = new ReminderInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    create = new CreateReminderUseCase(reminders, members, clock);
    update = new UpdateReminderUseCase(reminders, members, clock);
    remove = new DeleteReminderUseCase(reminders, members);
    list = new ListRemindersUseCase(reminders, members);

    await members.save(member('admin', 'admin'));
    await members.save(member('alice'));
    await members.save(member('bob'));
    await members.save(member('guest', 'guest'));
    await members.save(member('pending', 'member', 'pending'));
    await members.save(member('outsider', 'admin', 'active', 'household-2'));
  });

  const createAs = (userId: string, recipientIds?: string[]) =>
    create.execute({
      userId,
      householdId: HOUSEHOLD,
      title: 'Sortir les poubelles',
      remindAt: LATER,
      recurrence: 'weekly',
      recipientIds,
    });

  describe('create', () => {
    it('creates a reminder for its author when no recipient is given', async () => {
      const result = await createAs('alice');

      expect(result.createdById).toBe('alice');
      expect(result.recipientIds).toEqual(['alice']);
      expect(result.recurrence).toBe('weekly');
      expect(await reminders.findById(result.id)).not.toBeNull();
    });

    it('accepts other active members as recipients', async () => {
      const result = await createAs('alice', ['bob', 'alice']);

      expect(result.recipientIds).toEqual(['bob', 'alice']);
    });

    it('refuses a recipient who is not an active member', async () => {
      await expect(createAs('alice', ['guest'])).rejects.toThrow(
        InvalidReminderException,
      );
      await expect(createAs('alice', ['outsider'])).rejects.toThrow(
        InvalidReminderException,
      );
      await expect(createAs('alice', ['pending'])).rejects.toThrow(
        InvalidReminderException,
      );
    });

    it('refuses a date in the past', async () => {
      await expect(
        create.execute({
          userId: 'alice',
          householdId: HOUSEHOLD,
          title: 'Trop tard',
          remindAt: new Date('2026-12-05T09:59:00Z'),
        }),
      ).rejects.toThrow(InvalidReminderException);
    });

    it('refuses guests and non-members', async () => {
      await expect(createAs('guest')).rejects.toThrow(ForbiddenError);
      await expect(createAs('outsider')).rejects.toThrow(NotFoundError);
      await expect(createAs('pending')).rejects.toThrow(NotFoundError);
    });
  });

  describe('list', () => {
    it('shows the household reminders to active members, not to guests', async () => {
      await createAs('alice');
      await createAs('bob');

      expect(
        await list.execute({ userId: 'bob', householdId: HOUSEHOLD }),
      ).toHaveLength(2);
      await expect(
        list.execute({ userId: 'guest', householdId: HOUSEHOLD }),
      ).rejects.toThrow(ForbiddenError);
      await expect(
        list.execute({ userId: 'outsider', householdId: HOUSEHOLD }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('update', () => {
    it('lets the author change the reminder', async () => {
      const { id } = await createAs('alice');

      const result = await update.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        reminderId: id,
        title: 'Sortir le verre',
        recipientIds: ['alice', 'bob'],
        isCompleted: true,
      });

      expect(result.title).toBe('Sortir le verre');
      expect(result.recipientIds).toEqual(['alice', 'bob']);
      expect(result.isCompleted).toBe(true);
    });

    it('lets an admin change any reminder, but not another member', async () => {
      const { id } = await createAs('alice');

      await expect(
        update.execute({
          userId: 'admin',
          householdId: HOUSEHOLD,
          reminderId: id,
          title: 'Ok',
        }),
      ).resolves.toMatchObject({ title: 'Ok' });
      await expect(
        update.execute({
          userId: 'bob',
          householdId: HOUSEHOLD,
          reminderId: id,
          title: 'Non',
        }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('pauses a reminder and changes its notice', async () => {
      const { id } = await createAs('alice');

      const result = await update.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        reminderId: id,
        isPaused: true,
        notifyBeforeMinutes: 60,
      });

      expect(result).toMatchObject({ isPaused: true, notifyBeforeMinutes: 60 });
    });

    it('refuses a new date in the past', async () => {
      const { id } = await createAs('alice');

      await expect(
        update.execute({
          userId: 'alice',
          householdId: HOUSEHOLD,
          reminderId: id,
          remindAt: new Date('2026-12-01T10:00:00Z'),
        }),
      ).rejects.toThrow(InvalidReminderException);
    });

    it('does not find a reminder from another household', async () => {
      const { id } = await createAs('alice');

      await expect(
        update.execute({
          userId: 'outsider',
          householdId: 'household-2',
          reminderId: id,
          title: 'x',
        }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('lets the author delete the reminder', async () => {
      const { id } = await createAs('alice');

      await remove.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        reminderId: id,
      });

      expect(await reminders.findById(id)).toBeNull();
    });

    it('refuses another member', async () => {
      const { id } = await createAs('alice');

      await expect(
        remove.execute({
          userId: 'bob',
          householdId: HOUSEHOLD,
          reminderId: id,
        }),
      ).rejects.toThrow(ForbiddenError);
      expect(await reminders.findById(id)).not.toBeNull();
    });
  });
});
