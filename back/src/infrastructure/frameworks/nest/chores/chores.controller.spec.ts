import { EventEmitter } from 'events';
import type { Request, Response } from 'express';
import { HouseholdMember } from '../../../../domain/entities/household-member.entity';
import { NotFoundError } from '../../../../domain/errors/not-found.error';
import { CreateChoreUseCase } from '../../../../application/usecases/chores/create-chore.usecase';
import { UpdateChoreUseCase } from '../../../../application/usecases/chores/update-chore.usecase';
import { DeleteChoreUseCase } from '../../../../application/usecases/chores/delete-chore.usecase';
import { UpdateChoreStatusUseCase } from '../../../../application/usecases/chores/update-chore-status.usecase';
import { ListChoresUseCase } from '../../../../application/usecases/chores/list-chores.usecase';
import { WatchChoresUseCase } from '../../../../application/usecases/chores/watch-chores.usecase';
import { ChoreInMemoryRepository } from '../../../repositories/in-memory/chore.in-memory.repository';
import { HouseholdMemberInMemoryRepository } from '../../../repositories/in-memory/household-member.in-memory.repository';
import { ChoreReminders } from '../../../../application/usecases/chores/chore-reminders';
import { ReminderInMemoryRepository } from '../../../repositories/in-memory/reminder.in-memory.repository';
import { ChoreStreamService } from '../../../services/chore-stream.service';
import { ChoresController, STREAM_HEARTBEAT_MS } from './chores.controller';

const HOUSEHOLD = 'household-1';

const member = (userId: string, role: 'admin' | 'member' = 'member') =>
  new HouseholdMember({
    id: `m-${userId}`,
    userId,
    householdId: HOUSEHOLD,
    role,
    status: 'active',
  });

const fakeResponse = () => {
  const res = {
    writeHead: jest.fn(),
    write: jest.fn(),
    end: jest.fn(),
  };
  return res as unknown as Response & typeof res;
};

describe('ChoresController', () => {
  let chores: ChoreInMemoryRepository;
  let members: HouseholdMemberInMemoryRepository;
  let stream: ChoreStreamService;
  let controller: ChoresController;
  const alice = { sub: 'alice' };
  const bob = { sub: 'bob' };

  beforeEach(async () => {
    chores = new ChoreInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    stream = new ChoreStreamService();
    const reminders = new ChoreReminders(new ReminderInMemoryRepository());
    controller = new ChoresController(
      new CreateChoreUseCase(chores, members, stream, reminders),
      new UpdateChoreUseCase(chores, members, stream, reminders),
      new DeleteChoreUseCase(chores, members, stream, reminders),
      new UpdateChoreStatusUseCase(chores, members, stream, reminders),
      new ListChoresUseCase(chores, members, reminders),
      new WatchChoresUseCase(members, stream),
    );

    await members.save(member('alice', 'admin'));
    await members.save(member('bob'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const createChore = () =>
    controller.create(alice, HOUSEHOLD, {
      name: 'Faire la vaisselle',
      dueDate: '2026-12-10T18:00:00.000Z',
      assignedToId: 'bob',
      tags: ['cuisine'],
    });

  it('creates a chore from the DTO, converting the due date', async () => {
    const result = await createChore();

    expect(result.createdById).toBe('alice');
    expect(result.dueDate).toEqual(new Date('2026-12-10T18:00:00.000Z'));
    expect(result.status).toBe('todo');
  });

  it('lists the chores of the household', async () => {
    await createChore();

    const result = await controller.findAll(bob, HOUSEHOLD);

    expect(result).toHaveLength(1);
  });

  it('updates a chore and keeps the due date when none is sent', async () => {
    const created = await createChore();

    const result = await controller.update(alice, HOUSEHOLD, created.id, {
      name: 'Vaisselle',
    });

    expect(result.name).toBe('Vaisselle');
    expect(result.dueDate).toEqual(created.dueDate);
  });

  it('changes the status', async () => {
    const created = await createChore();

    const result = await controller.updateStatus(bob, HOUSEHOLD, created.id, {
      status: 'done',
    });

    expect(result.status).toBe('done');
  });

  it('deletes a chore', async () => {
    const created = await createChore();

    await controller.delete(alice, HOUSEHOLD, created.id);

    expect(await chores.findById(created.id)).toBeNull();
  });

  describe('stream', () => {
    it('opens an SSE stream and sends the household events', async () => {
      const req = new EventEmitter() as Request;
      const res = fakeResponse();

      await controller.stream(bob, HOUSEHOLD, req, res);
      const created = await createChore();

      expect(res.writeHead).toHaveBeenCalledWith(
        200,
        expect.objectContaining({ 'Content-Type': 'text/event-stream' }),
      );
      expect(res.write).toHaveBeenCalledWith(
        `event: created\ndata: ${JSON.stringify({
          type: 'created',
          householdId: HOUSEHOLD,
          chore: created,
        })}\n\n`,
      );

      req.emit('close');
    });

    it('sends a heartbeat and cleans up when the client leaves', async () => {
      jest.useFakeTimers();
      const req = new EventEmitter() as Request;
      const res = fakeResponse();

      await controller.stream(bob, HOUSEHOLD, req, res);
      jest.advanceTimersByTime(STREAM_HEARTBEAT_MS);
      expect(res.write).toHaveBeenCalledWith(': ping\n\n');

      req.emit('close');
      res.write.mockClear();
      jest.advanceTimersByTime(STREAM_HEARTBEAT_MS);

      expect(res.end).toHaveBeenCalled();
      expect(res.write).not.toHaveBeenCalled();
      expect(stream.listenerCount(HOUSEHOLD)).toBe(0);
    });

    it('does not leak when the client leaves before the stream opens', async () => {
      const req = new EventEmitter() as Request;
      const res = fakeResponse();

      const opening = controller.stream(bob, HOUSEHOLD, req, res);
      req.emit('close');
      await opening;

      expect(res.writeHead).not.toHaveBeenCalled();
      expect(stream.listenerCount(HOUSEHOLD)).toBe(0);
    });

    it('refuses non-members before opening the stream', async () => {
      const req = new EventEmitter() as Request;
      const res = fakeResponse();

      await expect(
        controller.stream({ sub: 'outsider' }, HOUSEHOLD, req, res),
      ).rejects.toThrow(NotFoundError);
      expect(res.writeHead).not.toHaveBeenCalled();
    });
  });
});
