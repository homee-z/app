import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { InvalidChoreException } from '../../../domain/entities/chore.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { InvalidChoreStatusException } from '../../../domain/value-objects/chore-status.value-object';
import { HouseholdMemberInMemoryRepository } from '../../../infrastructure/repositories/in-memory/household-member.in-memory.repository';
import { ChoreInMemoryRepository } from '../../../infrastructure/repositories/in-memory/chore.in-memory.repository';
import { ReminderInMemoryRepository } from '../../../infrastructure/repositories/in-memory/reminder.in-memory.repository';
import { ChoreStreamService } from '../../../infrastructure/services/chore-stream.service';
import {
  ChoreEvent,
  ChoreEventListener,
  ChoreEventsInterface,
} from '../../services/chore-events.interface';
import { NotifyUserUsecase } from '../notifications/notify-user.usecase';
import { ChoreReminders } from './chore-reminders';
import { CreateChoreUseCase } from './create-chore.usecase';
import { DeleteChoreUseCase } from './delete-chore.usecase';
import { ListChoresUseCase } from './list-chores.usecase';
import { UpdateChoreStatusUseCase } from './update-chore-status.usecase';
import { UpdateChoreUseCase } from './update-chore.usecase';
import { WatchChoresUseCase } from './watch-chores.usecase';

const HOUSEHOLD = 'household-1';
const DUE = new Date('2026-12-10T18:00:00Z');
const NOW = new Date('2026-12-06T10:00:00Z');
const REMIND_AT = new Date('2026-12-10T08:00:00Z');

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

class RecordingChoreEvents implements ChoreEventsInterface {
  public published: ChoreEvent[] = [];

  publish(event: ChoreEvent): void {
    this.published.push(event);
  }

  subscribe(_householdId: string, _listener: ChoreEventListener): () => void {
    return () => undefined;
  }
}

describe('Chores use cases', () => {
  let chores: ChoreInMemoryRepository;
  let members: HouseholdMemberInMemoryRepository;
  let events: RecordingChoreEvents;
  let reminderRepo: ReminderInMemoryRepository;
  let reminders: ChoreReminders;
  let notifyUser: { execute: jest.Mock };
  let create: CreateChoreUseCase;
  let update: UpdateChoreUseCase;
  let updateStatus: UpdateChoreStatusUseCase;
  let remove: DeleteChoreUseCase;
  let list: ListChoresUseCase;

  beforeEach(async () => {
    chores = new ChoreInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    events = new RecordingChoreEvents();
    reminderRepo = new ReminderInMemoryRepository();
    reminders = new ChoreReminders(reminderRepo, () => NOW);
    notifyUser = { execute: jest.fn().mockResolvedValue(undefined) };
    create = new CreateChoreUseCase(
      chores,
      members,
      events,
      reminders,
      notifyUser as unknown as NotifyUserUsecase,
    );
    update = new UpdateChoreUseCase(
      chores,
      members,
      events,
      reminders,
      notifyUser as unknown as NotifyUserUsecase,
    );
    updateStatus = new UpdateChoreStatusUseCase(
      chores,
      members,
      events,
      reminders,
    );
    remove = new DeleteChoreUseCase(chores, members, events, reminders);
    list = new ListChoresUseCase(chores, members, reminders);

    await members.save(member('admin', 'admin'));
    await members.save(member('alice'));
    await members.save(member('bob'));
    await members.save(member('guest', 'guest'));
    await members.save(member('pending', 'member', 'pending'));
    await members.save(member('outsider', 'admin', 'active', 'household-2'));
  });

  const createAs = (userId: string, assignedToId = 'bob', dueDate = DUE) =>
    create.execute({
      userId,
      householdId: HOUSEHOLD,
      assignedToId,
      name: 'Faire la vaisselle',
      dueDate,
      tags: ['cuisine'],
    });

  describe('create', () => {
    it('creates a chore to do, created by the user', async () => {
      const result = await createAs('alice');

      expect(result.createdById).toBe('alice');
      expect(result.assignedToId).toBe('bob');
      expect(result.status).toBe('todo');
      expect(result.tags).toEqual(['cuisine']);
      expect(await chores.findById(result.id)).not.toBeNull();
    });

    it('publishes a "created" event', async () => {
      const result = await createAs('alice');

      expect(events.published).toEqual([
        { type: 'created', householdId: HOUSEHOLD, chore: result },
      ]);
    });

    it('can assign a guest', async () => {
      const result = await createAs('alice', 'guest');

      expect(result.assignedToId).toBe('guest');
    });

    it('refuses a guest as author', async () => {
      await expect(createAs('guest')).rejects.toThrow(ForbiddenError);
    });

    it('hides the household from non-members and pending members', async () => {
      await expect(createAs('outsider')).rejects.toThrow(NotFoundError);
      await expect(createAs('pending')).rejects.toThrow(NotFoundError);
    });

    it('refuses an assignee who is not an active member', async () => {
      await expect(createAs('alice', 'outsider')).rejects.toThrow(
        InvalidChoreException,
      );
      await expect(createAs('alice', 'pending')).rejects.toThrow(
        InvalidChoreException,
      );
      expect(events.published).toHaveLength(0);
    });

    it('notifies the assignee when the chore is not self-assigned', async () => {
      await createAs('alice', 'bob');

      expect(notifyUser.execute).toHaveBeenCalledTimes(1);
      expect(notifyUser.execute).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'bob',
          payload: expect.objectContaining({
            body: expect.stringContaining('Faire la vaisselle'),
          }),
        }),
      );
    });

    it('does not notify when self-assigning', async () => {
      await createAs('alice', 'alice');

      expect(notifyUser.execute).not.toHaveBeenCalled();
    });

    it('still creates the chore when notifying the assignee fails', async () => {
      notifyUser.execute.mockRejectedValueOnce(new Error('push failed'));

      const result = await createAs('alice', 'bob');

      expect(result.assignedToId).toBe('bob');
    });
  });

  describe('list', () => {
    it('lists the chores of the household by due date, guests included', async () => {
      await createAs('alice', 'bob', new Date('2026-12-20T00:00:00Z'));
      await createAs('alice', 'bob', new Date('2026-12-01T00:00:00Z'));

      const result = await list.execute({
        userId: 'guest',
        householdId: HOUSEHOLD,
      });

      expect(result.map((c) => c.dueDate.toISOString())).toEqual([
        '2026-12-01T00:00:00.000Z',
        '2026-12-20T00:00:00.000Z',
      ]);
    });

    it('hides the household from non-members', async () => {
      await expect(
        list.execute({ userId: 'outsider', householdId: HOUSEHOLD }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('update', () => {
    it('updates the chore and publishes an "updated" event', async () => {
      const created = await createAs('alice');
      events.published = [];

      const result = await update.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        name: 'Vaisselle',
        assignedToId: 'alice',
      });

      expect(result.name).toBe('Vaisselle');
      expect(result.assignedToId).toBe('alice');
      expect(events.published).toEqual([
        { type: 'updated', householdId: HOUSEHOLD, chore: result },
      ]);
    });

    it('refuses a guest', async () => {
      const created = await createAs('alice');

      await expect(
        update.execute({
          userId: 'guest',
          householdId: HOUSEHOLD,
          choreId: created.id,
          name: 'Vaisselle',
        }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('refuses an assignee who is not an active member', async () => {
      const created = await createAs('alice');

      await expect(
        update.execute({
          userId: 'alice',
          householdId: HOUSEHOLD,
          choreId: created.id,
          assignedToId: 'outsider',
        }),
      ).rejects.toThrow(InvalidChoreException);
    });

    it('refuses to reassign a done chore', async () => {
      const created = await createAs('alice');
      await updateStatus.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        status: 'done',
      });

      await expect(
        update.execute({
          userId: 'alice',
          householdId: HOUSEHOLD,
          choreId: created.id,
          assignedToId: 'alice',
        }),
      ).rejects.toThrow(InvalidChoreException);
    });

    it('does not find a chore of another household', async () => {
      const created = await createAs('alice');

      await expect(
        update.execute({
          userId: 'outsider',
          householdId: 'household-2',
          choreId: created.id,
          name: 'Vaisselle',
        }),
      ).rejects.toThrow(NotFoundError);
    });

    it('notifies the new assignee on reassignment', async () => {
      const created = await createAs('alice', 'bob');
      notifyUser.execute.mockClear();

      await update.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        assignedToId: 'alice',
      });

      expect(notifyUser.execute).toHaveBeenCalledTimes(1);
      expect(notifyUser.execute).toHaveBeenCalledWith(
        expect.objectContaining({ userId: 'alice' }),
      );
    });

    it('does not notify when the assignee does not change', async () => {
      const created = await createAs('alice', 'bob');
      notifyUser.execute.mockClear();

      await update.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        name: 'Vaisselle',
      });

      expect(notifyUser.execute).not.toHaveBeenCalled();
    });

    it('does not notify when the acting user reassigns the chore to themselves', async () => {
      const created = await createAs('alice', 'alice');
      notifyUser.execute.mockClear();

      await update.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        assignedToId: 'bob',
      });

      expect(notifyUser.execute).not.toHaveBeenCalled();
    });

    it('still updates the chore when notifying the new assignee fails', async () => {
      const created = await createAs('alice', 'bob');
      notifyUser.execute.mockClear();
      notifyUser.execute.mockRejectedValueOnce(new Error('push failed'));

      const result = await update.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        assignedToId: 'alice',
      });

      expect(result.assignedToId).toBe('alice');
    });
  });

  describe('update status', () => {
    it('lets the assignee change the status', async () => {
      const created = await createAs('alice', 'bob');

      const result = await updateStatus.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        status: 'in_progress',
      });

      expect(result.status).toBe('in_progress');
      expect((await chores.findById(created.id))?.status.value).toBe(
        'in_progress',
      );
    });

    it('lets an admin change the status', async () => {
      const created = await createAs('alice', 'bob');

      const result = await updateStatus.execute({
        userId: 'admin',
        householdId: HOUSEHOLD,
        choreId: created.id,
        status: 'done',
      });

      expect(result.status).toBe('done');
    });

    it('refuses other members, even the author', async () => {
      const created = await createAs('alice', 'bob');

      await expect(
        updateStatus.execute({
          userId: 'alice',
          householdId: HOUSEHOLD,
          choreId: created.id,
          status: 'done',
        }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('rejects an unknown status', async () => {
      const created = await createAs('alice', 'bob');

      await expect(
        updateStatus.execute({
          userId: 'bob',
          householdId: HOUSEHOLD,
          choreId: created.id,
          status: 'late',
        }),
      ).rejects.toThrow(InvalidChoreStatusException);
    });

    it('publishes an "updated" event', async () => {
      const created = await createAs('alice', 'bob');
      events.published = [];

      const result = await updateStatus.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        choreId: created.id,
        status: 'done',
      });

      expect(events.published).toEqual([
        { type: 'updated', householdId: HOUSEHOLD, chore: result },
      ]);
    });
  });

  describe('delete', () => {
    it('lets the author delete the chore and publishes a "deleted" event', async () => {
      const created = await createAs('alice');
      events.published = [];

      await remove.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        choreId: created.id,
      });

      expect(await chores.findById(created.id)).toBeNull();
      expect(events.published).toEqual([
        { type: 'deleted', householdId: HOUSEHOLD, choreId: created.id },
      ]);
    });

    it('lets an admin delete the chore', async () => {
      const created = await createAs('alice');

      await remove.execute({
        userId: 'admin',
        householdId: HOUSEHOLD,
        choreId: created.id,
      });

      expect(await chores.findById(created.id)).toBeNull();
    });

    it('refuses other members, even the assignee', async () => {
      const created = await createAs('alice', 'bob');

      await expect(
        remove.execute({
          userId: 'bob',
          householdId: HOUSEHOLD,
          choreId: created.id,
        }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('throws NotFoundError for an unknown chore', async () => {
      await expect(
        remove.execute({
          userId: 'admin',
          householdId: HOUSEHOLD,
          choreId: 'missing',
        }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('reminder', () => {
    const remindAs = (
      userId: string,
      reminder: { remindAt: Date; notifyBeforeMinutes: number } | null,
    ) =>
      create.execute({
        userId,
        householdId: HOUSEHOLD,
        assignedToId: 'bob',
        name: 'Faire la vaisselle',
        dueDate: DUE,
        reminder,
      });

    it('creates a reminder for the assignee', async () => {
      const result = await remindAs('alice', {
        remindAt: REMIND_AT,
        notifyBeforeMinutes: 1440,
      });

      expect(result.reminder).toEqual({
        remindAt: REMIND_AT,
        notifyBeforeMinutes: 1440,
      });
      const [saved] = await reminderRepo.findByHousehold(HOUSEHOLD);
      expect(saved.title).toBe('Corvée : Faire la vaisselle');
      expect(saved.recipientIds).toEqual(['bob']);
      expect(saved.createdById).toBe('alice');
      expect((await chores.findById(result.id))?.reminderId).toBe(saved.id);
    });

    it('has no reminder by default', async () => {
      const result = await createAs('alice');

      expect(result.reminder).toBeNull();
      expect(await reminderRepo.findByHousehold(HOUSEHOLD)).toHaveLength(0);
    });

    it('refuses a reminder time already passed', async () => {
      await expect(
        remindAs('alice', {
          remindAt: new Date('2026-12-06T09:00:00Z'),
          notifyBeforeMinutes: 0,
        }),
      ).rejects.toThrow("L'heure du rappel est déjà passée.");
      await expect(
        remindAs('alice', { remindAt: REMIND_AT, notifyBeforeMinutes: 7200 }),
      ).rejects.toThrow(InvalidChoreException);
      expect(await chores.findByHousehold(HOUSEHOLD)).toHaveLength(0);
    });

    it('reschedules, follows the assignee and removes the reminder', async () => {
      const created = await remindAs('alice', {
        remindAt: REMIND_AT,
        notifyBeforeMinutes: 0,
      });

      const moved = await update.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        choreId: created.id,
        assignedToId: 'alice',
        reminder: { remindAt: REMIND_AT, notifyBeforeMinutes: 2880 },
      });
      expect(moved.reminder?.notifyBeforeMinutes).toBe(2880);
      const [saved] = await reminderRepo.findByHousehold(HOUSEHOLD);
      expect(saved.recipientIds).toEqual(['alice']);

      const cleared = await update.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        choreId: created.id,
        reminder: null,
      });
      expect(cleared.reminder).toBeNull();
      expect(await reminderRepo.findByHousehold(HOUSEHOLD)).toHaveLength(0);
    });

    it('keeps an unchanged reminder even once its time has passed', async () => {
      const created = await remindAs('alice', {
        remindAt: REMIND_AT,
        notifyBeforeMinutes: 0,
      });
      const late = new ChoreReminders(
        reminderRepo,
        () => new Date('2026-12-11T00:00:00Z'),
      );
      const lateUpdate = new UpdateChoreUseCase(
        chores,
        members,
        events,
        late,
        notifyUser as unknown as NotifyUserUsecase,
      );

      const result = await lateUpdate.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        choreId: created.id,
        name: 'Vaisselle',
        reminder: { remindAt: REMIND_AT, notifyBeforeMinutes: 0 },
      });

      expect(result.reminder).not.toBeNull();
      const [saved] = await reminderRepo.findByHousehold(HOUSEHOLD);
      expect(saved.title).toBe('Corvée : Vaisselle');
      expect(saved.isCompleted).toBe(true);
    });

    it('completes the reminder with the chore and reopens it', async () => {
      const created = await remindAs('alice', {
        remindAt: REMIND_AT,
        notifyBeforeMinutes: 0,
      });
      const setStatus = (status: string) =>
        updateStatus.execute({
          userId: 'bob',
          householdId: HOUSEHOLD,
          choreId: created.id,
          status,
        });

      await setStatus('done');
      expect(
        (await reminderRepo.findByHousehold(HOUSEHOLD))[0].isCompleted,
      ).toBe(true);

      await setStatus('todo');
      expect(
        (await reminderRepo.findByHousehold(HOUSEHOLD))[0].isCompleted,
      ).toBe(false);
    });

    it('lists the chores with their reminder', async () => {
      await remindAs('alice', { remindAt: REMIND_AT, notifyBeforeMinutes: 0 });
      await createAs('alice');

      const result = await list.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
      });

      expect(
        result.map((c) => c.reminder?.notifyBeforeMinutes ?? null),
      ).toEqual([0, null]);
    });

    it('forgets a reminder deleted from the reminders page', async () => {
      const created = await remindAs('alice', {
        remindAt: REMIND_AT,
        notifyBeforeMinutes: 0,
      });
      const [saved] = await reminderRepo.findByHousehold(HOUSEHOLD);
      await reminderRepo.delete(saved.id);

      const result = await update.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        choreId: created.id,
        name: 'Vaisselle',
      });

      expect(result.reminder).toBeNull();
      expect((await chores.findById(created.id))?.reminderId).toBeNull();
    });

    it('deletes the reminder with the chore', async () => {
      const created = await remindAs('alice', {
        remindAt: REMIND_AT,
        notifyBeforeMinutes: 0,
      });

      await remove.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        choreId: created.id,
      });

      expect(await reminderRepo.findByHousehold(HOUSEHOLD)).toHaveLength(0);
    });
  });

  describe('watch', () => {
    it('forwards the events of the household to an active member', async () => {
      const stream = new ChoreStreamService();
      const watch = new WatchChoresUseCase(members, stream);
      const createWithStream = new CreateChoreUseCase(
        chores,
        members,
        stream,
        reminders,
        notifyUser as unknown as NotifyUserUsecase,
      );
      const onEvent = jest.fn();

      const unsubscribe = await watch.execute({
        userId: 'guest',
        householdId: HOUSEHOLD,
        onEvent,
      });
      const created = await createWithStream.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        assignedToId: 'bob',
        name: 'Faire la vaisselle',
        dueDate: DUE,
      });
      unsubscribe();

      expect(onEvent).toHaveBeenCalledWith({
        type: 'created',
        householdId: HOUSEHOLD,
        chore: created,
      });
      expect(stream.listenerCount(HOUSEHOLD)).toBe(0);
    });

    it('refuses non-members', async () => {
      const watch = new WatchChoresUseCase(members, new ChoreStreamService());

      await expect(
        watch.execute({
          userId: 'outsider',
          householdId: HOUSEHOLD,
          onEvent: jest.fn(),
        }),
      ).rejects.toThrow(NotFoundError);
    });
  });
});
