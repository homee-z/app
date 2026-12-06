import { EventEntity, EventProps, InvalidEventException } from './event.entity';

const START = new Date('2026-12-24T19:00:00Z');
const END = new Date('2026-12-24T23:00:00Z');

const props = (overrides: Partial<EventProps> = {}): EventProps => ({
  id: 'event-1',
  householdId: 'household-1',
  createdById: 'alice',
  assignedToId: 'bob',
  name: 'Repas de Noël',
  startDate: START,
  endDate: END,
  ...overrides,
});

describe('EventEntity', () => {
  it('creates an event with a trimmed name and an empty description by default', () => {
    const event = new EventEntity(props({ name: '  Repas de Noël  ' }));

    expect(event.name).toBe('Repas de Noël');
    expect(event.description).toBe('');
    expect(event.createdAt).toBeInstanceOf(Date);
  });

  it('rejects an empty or too long name', () => {
    expect(() => new EventEntity(props({ name: '   ' }))).toThrow(
      InvalidEventException,
    );
    expect(() => new EventEntity(props({ name: 'a'.repeat(101) }))).toThrow(
      InvalidEventException,
    );
  });

  it('rejects a too long description', () => {
    expect(
      () => new EventEntity(props({ description: 'a'.repeat(1001) })),
    ).toThrow(InvalidEventException);
  });

  it('rejects invalid dates', () => {
    expect(
      () => new EventEntity(props({ startDate: new Date('nope') })),
    ).toThrow(InvalidEventException);
    expect(() => new EventEntity(props({ endDate: new Date('nope') }))).toThrow(
      InvalidEventException,
    );
  });

  it('rejects an end before the start', () => {
    expect(
      () => new EventEntity(props({ startDate: END, endDate: START })),
    ).toThrow(InvalidEventException);
  });

  it('accepts an event that starts and ends at the same time', () => {
    expect(
      () => new EventEntity(props({ startDate: START, endDate: START })),
    ).not.toThrow();
  });

  it('updates only the given fields', () => {
    const event = new EventEntity(props({ description: 'Chez Alice' }));

    event.update({ name: 'Réveillon', assignedToId: 'alice' });

    expect(event.name).toBe('Réveillon');
    expect(event.assignedToId).toBe('alice');
    expect(event.description).toBe('Chez Alice');
    expect(event.startDate).toBe(START);
    expect(event.endDate).toBe(END);
  });

  it('checks the period with the dates it keeps', () => {
    const event = new EventEntity(props());

    expect(() =>
      event.update({ startDate: new Date('2026-12-25T01:00:00Z') }),
    ).toThrow(InvalidEventException);
    expect(event.startDate).toBe(START);
  });

  it('moves both dates at once', () => {
    const event = new EventEntity(props());
    const startDate = new Date('2026-12-31T20:00:00Z');
    const endDate = new Date('2027-01-01T02:00:00Z');

    event.update({ startDate, endDate });

    expect(event.startDate).toBe(startDate);
    expect(event.endDate).toBe(endDate);
  });

  it('changes nothing when an update is invalid', () => {
    const event = new EventEntity(props());

    expect(() =>
      event.update({ name: 'Réveillon', description: 'a'.repeat(1001) }),
    ).toThrow(InvalidEventException);
    expect(event.name).toBe('Repas de Noël');
  });
});
