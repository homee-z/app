import { EventEmitter } from 'events';
import type { Request, Response } from 'express';
import { HouseholdMember } from '../../../../domain/entities/household-member.entity';
import { NotFoundError } from '../../../../domain/errors/not-found.error';
import { CreateEventUseCase } from '../../../../application/usecases/events/create-event.usecase';
import { UpdateEventUseCase } from '../../../../application/usecases/events/update-event.usecase';
import { DeleteEventUseCase } from '../../../../application/usecases/events/delete-event.usecase';
import { ListEventsUseCase } from '../../../../application/usecases/events/list-events.usecase';
import { WatchEventsUseCase } from '../../../../application/usecases/events/watch-events.usecase';
import { EventInMemoryRepository } from '../../../repositories/in-memory/event.in-memory.repository';
import { HouseholdMemberInMemoryRepository } from '../../../repositories/in-memory/household-member.in-memory.repository';
import { EventStreamService } from '../../../services/event-stream.service';
import { EventsController, STREAM_HEARTBEAT_MS } from './events.controller';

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

describe('EventsController', () => {
  let events: EventInMemoryRepository;
  let members: HouseholdMemberInMemoryRepository;
  let stream: EventStreamService;
  let controller: EventsController;
  const alice = { sub: 'alice' };
  const bob = { sub: 'bob' };

  beforeEach(async () => {
    events = new EventInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    stream = new EventStreamService();
    controller = new EventsController(
      new CreateEventUseCase(events, members, stream),
      new UpdateEventUseCase(events, members, stream),
      new DeleteEventUseCase(events, members, stream),
      new ListEventsUseCase(events, members),
      new WatchEventsUseCase(members, stream),
    );

    await members.save(member('alice', 'admin'));
    await members.save(member('bob'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  const createEvent = () =>
    controller.create(alice, HOUSEHOLD, {
      name: 'Repas de Noël',
      startDate: '2026-12-24T19:00:00.000Z',
      endDate: '2026-12-24T23:00:00.000Z',
      assignedToId: 'bob',
    });

  it('creates an event from the DTO, converting the dates', async () => {
    const result = await createEvent();

    expect(result.createdById).toBe('alice');
    expect(result.startDate).toEqual(new Date('2026-12-24T19:00:00.000Z'));
    expect(result.endDate).toEqual(new Date('2026-12-24T23:00:00.000Z'));
  });

  it('lists the events of the household', async () => {
    await createEvent();

    const result = await controller.findAll(bob, HOUSEHOLD);

    expect(result).toHaveLength(1);
  });

  it('updates an event and keeps the dates when none are sent', async () => {
    const created = await createEvent();

    const result = await controller.update(alice, HOUSEHOLD, created.id, {
      name: 'Réveillon',
    });

    expect(result.name).toBe('Réveillon');
    expect(result.startDate).toEqual(created.startDate);
    expect(result.endDate).toEqual(created.endDate);
  });

  it('deletes an event', async () => {
    const created = await createEvent();

    await controller.delete(alice, HOUSEHOLD, created.id);

    expect(await events.findById(created.id)).toBeNull();
  });

  describe('stream', () => {
    it('opens an SSE stream and sends the household changes', async () => {
      const req = new EventEmitter() as Request;
      const res = fakeResponse();

      await controller.stream(bob, HOUSEHOLD, req, res);
      const created = await createEvent();

      expect(res.writeHead).toHaveBeenCalledWith(
        200,
        expect.objectContaining({ 'Content-Type': 'text/event-stream' }),
      );
      expect(res.write).toHaveBeenCalledWith(
        `event: created\ndata: ${JSON.stringify({
          type: 'created',
          householdId: HOUSEHOLD,
          event: created,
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
