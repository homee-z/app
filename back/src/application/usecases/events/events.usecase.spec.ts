import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { InvalidEventException } from '../../../domain/entities/event.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { HouseholdMemberInMemoryRepository } from '../../../infrastructure/repositories/in-memory/household-member.in-memory.repository';
import { EventInMemoryRepository } from '../../../infrastructure/repositories/in-memory/event.in-memory.repository';
import { EventStreamService } from '../../../infrastructure/services/event-stream.service';
import {
  EventChange,
  EventChangeListener,
  EventChangesInterface,
} from '../../services/event-changes.interface';
import { CreateEventUseCase } from './create-event.usecase';
import { DeleteEventUseCase } from './delete-event.usecase';
import { ListEventsUseCase } from './list-events.usecase';
import { UpdateEventUseCase } from './update-event.usecase';
import { WatchEventsUseCase } from './watch-events.usecase';

const HOUSEHOLD = 'household-1';
const START = new Date('2026-12-24T19:00:00Z');
const END = new Date('2026-12-24T23:00:00Z');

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

class RecordingEventChanges implements EventChangesInterface {
  public published: EventChange[] = [];

  publish(change: EventChange): void {
    this.published.push(change);
  }

  subscribe(_householdId: string, _listener: EventChangeListener): () => void {
    return () => undefined;
  }
}

describe('Events use cases', () => {
  let events: EventInMemoryRepository;
  let members: HouseholdMemberInMemoryRepository;
  let changes: RecordingEventChanges;
  let create: CreateEventUseCase;
  let update: UpdateEventUseCase;
  let remove: DeleteEventUseCase;
  let list: ListEventsUseCase;

  beforeEach(async () => {
    events = new EventInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    changes = new RecordingEventChanges();
    create = new CreateEventUseCase(events, members, changes);
    update = new UpdateEventUseCase(events, members, changes);
    remove = new DeleteEventUseCase(events, members, changes);
    list = new ListEventsUseCase(events, members);

    await members.save(member('admin', 'admin'));
    await members.save(member('alice'));
    await members.save(member('bob'));
    await members.save(member('guest', 'guest'));
    await members.save(member('pending', 'member', 'pending'));
    await members.save(member('outsider', 'admin', 'active', 'household-2'));
  });

  const createAs = (
    userId: string,
    assignedToId = 'bob',
    startDate = START,
    endDate = END,
  ) =>
    create.execute({
      userId,
      householdId: HOUSEHOLD,
      assignedToId,
      name: 'Repas de Noël',
      startDate,
      endDate,
    });

  describe('create', () => {
    it('creates an event, created by the user', async () => {
      const result = await createAs('alice');

      expect(result.createdById).toBe('alice');
      expect(result.assignedToId).toBe('bob');
      expect(result.startDate).toEqual(START);
      expect(await events.findById(result.id)).not.toBeNull();
    });

    it('publishes a "created" change', async () => {
      const result = await createAs('alice');

      expect(changes.published).toEqual([
        { type: 'created', householdId: HOUSEHOLD, event: result },
      ]);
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
        InvalidEventException,
      );
      await expect(createAs('alice', 'pending')).rejects.toThrow(
        InvalidEventException,
      );
      expect(changes.published).toHaveLength(0);
    });

    it('refuses an end before the start', async () => {
      await expect(createAs('alice', 'bob', END, START)).rejects.toThrow(
        InvalidEventException,
      );
    });
  });

  describe('list', () => {
    it('lists the events of the household by start date, guests included', async () => {
      await createAs(
        'alice',
        'bob',
        new Date('2026-12-31T20:00:00Z'),
        new Date('2027-01-01T02:00:00Z'),
      );
      await createAs('alice');

      const result = await list.execute({
        userId: 'guest',
        householdId: HOUSEHOLD,
      });

      expect(result.map((e) => e.startDate.toISOString())).toEqual([
        '2026-12-24T19:00:00.000Z',
        '2026-12-31T20:00:00.000Z',
      ]);
    });

    it('hides the household from non-members', async () => {
      await expect(
        list.execute({ userId: 'outsider', householdId: HOUSEHOLD }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('update', () => {
    it('updates the event and publishes an "updated" change', async () => {
      const created = await createAs('alice');
      changes.published = [];

      const result = await update.execute({
        userId: 'bob',
        householdId: HOUSEHOLD,
        eventId: created.id,
        name: 'Réveillon',
        assignedToId: 'alice',
      });

      expect(result.name).toBe('Réveillon');
      expect(result.assignedToId).toBe('alice');
      expect(changes.published).toEqual([
        { type: 'updated', householdId: HOUSEHOLD, event: result },
      ]);
    });

    it('refuses a guest', async () => {
      const created = await createAs('alice');

      await expect(
        update.execute({
          userId: 'guest',
          householdId: HOUSEHOLD,
          eventId: created.id,
          name: 'Réveillon',
        }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('refuses an assignee who is not an active member', async () => {
      const created = await createAs('alice');

      await expect(
        update.execute({
          userId: 'alice',
          householdId: HOUSEHOLD,
          eventId: created.id,
          assignedToId: 'outsider',
        }),
      ).rejects.toThrow(InvalidEventException);
    });

    it('refuses to move the start after the end', async () => {
      const created = await createAs('alice');

      await expect(
        update.execute({
          userId: 'alice',
          householdId: HOUSEHOLD,
          eventId: created.id,
          startDate: new Date('2026-12-25T01:00:00Z'),
        }),
      ).rejects.toThrow(InvalidEventException);
    });

    it('does not find an event of another household', async () => {
      const created = await createAs('alice');

      await expect(
        update.execute({
          userId: 'outsider',
          householdId: 'household-2',
          eventId: created.id,
          name: 'Réveillon',
        }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('delete', () => {
    it('lets the author delete the event and publishes a "deleted" change', async () => {
      const created = await createAs('alice');
      changes.published = [];

      await remove.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        eventId: created.id,
      });

      expect(await events.findById(created.id)).toBeNull();
      expect(changes.published).toEqual([
        { type: 'deleted', householdId: HOUSEHOLD, eventId: created.id },
      ]);
    });

    it('lets an admin delete the event', async () => {
      const created = await createAs('alice');

      await remove.execute({
        userId: 'admin',
        householdId: HOUSEHOLD,
        eventId: created.id,
      });

      expect(await events.findById(created.id)).toBeNull();
    });

    it('refuses other members, even the assignee', async () => {
      const created = await createAs('alice', 'bob');

      await expect(
        remove.execute({
          userId: 'bob',
          householdId: HOUSEHOLD,
          eventId: created.id,
        }),
      ).rejects.toThrow(ForbiddenError);
    });

    it('throws NotFoundError for an unknown event', async () => {
      await expect(
        remove.execute({
          userId: 'admin',
          householdId: HOUSEHOLD,
          eventId: 'missing',
        }),
      ).rejects.toThrow(NotFoundError);
    });
  });

  describe('watch', () => {
    it('forwards the changes of the household to an active member', async () => {
      const stream = new EventStreamService();
      const watch = new WatchEventsUseCase(members, stream);
      const createWithStream = new CreateEventUseCase(events, members, stream);
      const onChange = jest.fn();

      const unsubscribe = await watch.execute({
        userId: 'guest',
        householdId: HOUSEHOLD,
        onChange,
      });
      const created = await createWithStream.execute({
        userId: 'alice',
        householdId: HOUSEHOLD,
        assignedToId: 'bob',
        name: 'Repas de Noël',
        startDate: START,
        endDate: END,
      });
      unsubscribe();

      expect(onChange).toHaveBeenCalledWith({
        type: 'created',
        householdId: HOUSEHOLD,
        event: created,
      });
      expect(stream.listenerCount(HOUSEHOLD)).toBe(0);
    });

    it('refuses non-members', async () => {
      const watch = new WatchEventsUseCase(members, new EventStreamService());

      await expect(
        watch.execute({
          userId: 'outsider',
          householdId: HOUSEHOLD,
          onChange: jest.fn(),
        }),
      ).rejects.toThrow(NotFoundError);
    });
  });
});
