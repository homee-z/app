import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { InvalidChoreException } from '../../../domain/entities/chore.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { InvalidChoreStatusException } from '../../../domain/value-objects/chore-status.value-object';
import { HouseholdMemberInMemoryRepository } from '../../../infrastructure/repositories/in-memory/household-member.in-memory.repository';
import { ChoreInMemoryRepository } from '../../../infrastructure/repositories/in-memory/chore.in-memory.repository';
import { ChoreStreamService } from '../../../infrastructure/services/chore-stream.service';
import {
  ChoreEvent,
  ChoreEventListener,
  ChoreEventsInterface,
} from '../../services/chore-events.interface';
import { CreateChoreUseCase } from './create-chore.usecase';
import { DeleteChoreUseCase } from './delete-chore.usecase';
import { ListChoresUseCase } from './list-chores.usecase';
import { UpdateChoreStatusUseCase } from './update-chore-status.usecase';
import { UpdateChoreUseCase } from './update-chore.usecase';
import { WatchChoresUseCase } from './watch-chores.usecase';

const HOUSEHOLD = 'household-1';
const DUE = new Date('2026-12-10T18:00:00Z');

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
  let create: CreateChoreUseCase;
  let update: UpdateChoreUseCase;
  let updateStatus: UpdateChoreStatusUseCase;
  let remove: DeleteChoreUseCase;
  let list: ListChoresUseCase;

  beforeEach(async () => {
    chores = new ChoreInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    events = new RecordingChoreEvents();
    create = new CreateChoreUseCase(chores, members, events);
    update = new UpdateChoreUseCase(chores, members, events);
    updateStatus = new UpdateChoreStatusUseCase(chores, members, events);
    remove = new DeleteChoreUseCase(chores, members, events);
    list = new ListChoresUseCase(chores, members);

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

  describe('watch', () => {
    it('forwards the events of the household to an active member', async () => {
      const stream = new ChoreStreamService();
      const watch = new WatchChoresUseCase(members, stream);
      const createWithStream = new CreateChoreUseCase(chores, members, stream);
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
