import { ChoreStatus } from '../value-objects/chore-status.value-object';
import { ChoreEntity, ChoreProps, InvalidChoreException } from './chore.entity';

const props = (overrides: Partial<ChoreProps> = {}): ChoreProps => ({
  id: 'chore-1',
  householdId: 'household-1',
  createdById: 'alice',
  assignedToId: 'bob',
  name: 'Faire la vaisselle',
  dueDate: new Date('2026-12-10T18:00:00Z'),
  ...overrides,
});

describe('ChoreEntity', () => {
  it('creates a chore to do by default, with trimmed name and empty extras', () => {
    const chore = new ChoreEntity(props({ name: '  Passer l’aspirateur  ' }));

    expect(chore.name).toBe('Passer l’aspirateur');
    expect(chore.status.value).toBe('todo');
    expect(chore.description).toBe('');
    expect(chore.tags).toEqual([]);
    expect(chore.createdAt).toBeInstanceOf(Date);
  });

  it('rejects an empty or too long name', () => {
    expect(() => new ChoreEntity(props({ name: '   ' }))).toThrow(
      InvalidChoreException,
    );
    expect(() => new ChoreEntity(props({ name: 'a'.repeat(101) }))).toThrow(
      InvalidChoreException,
    );
  });

  it('rejects a too long description', () => {
    expect(
      () => new ChoreEntity(props({ description: 'a'.repeat(1001) })),
    ).toThrow(InvalidChoreException);
  });

  it('rejects an invalid due date', () => {
    expect(() => new ChoreEntity(props({ dueDate: new Date('nope') }))).toThrow(
      InvalidChoreException,
    );
  });

  it('trims tags and removes empty ones and duplicates', () => {
    const chore = new ChoreEntity(
      props({ tags: [' cuisine ', 'cuisine', '', 'courses'] }),
    );

    expect(chore.tags).toEqual(['cuisine', 'courses']);
  });

  it('rejects too many tags or a too long tag', () => {
    const tooMany = Array.from({ length: 11 }, (_, i) => `tag-${i}`);

    expect(() => new ChoreEntity(props({ tags: tooMany }))).toThrow(
      InvalidChoreException,
    );
    expect(() => new ChoreEntity(props({ tags: ['a'.repeat(31)] }))).toThrow(
      InvalidChoreException,
    );
  });

  it('updates only the given fields', () => {
    const chore = new ChoreEntity(props({ description: 'Évier' }));
    const dueDate = new Date('2026-12-12T09:00:00Z');

    chore.update({ name: 'Vaisselle', dueDate });

    expect(chore.name).toBe('Vaisselle');
    expect(chore.dueDate).toBe(dueDate);
    expect(chore.description).toBe('Évier');
    expect(chore.assignedToId).toBe('bob');
  });

  it('validates the fields it updates', () => {
    const chore = new ChoreEntity(props());

    expect(() => chore.update({ name: '' })).toThrow(InvalidChoreException);
    expect(() => chore.update({ dueDate: new Date('nope') })).toThrow(
      InvalidChoreException,
    );
  });

  it('lets the assignee or an admin change the status', () => {
    const chore = new ChoreEntity(props());

    expect(chore.canChangeStatus('bob', false)).toBe(true);
    expect(chore.canChangeStatus('carol', true)).toBe(true);
    expect(chore.canChangeStatus('alice', false)).toBe(false);
  });

  it('changes the status', () => {
    const chore = new ChoreEntity(props());

    chore.changeStatus(ChoreStatus.inProgress());

    expect(chore.status.value).toBe('in_progress');
  });

  it('reassigns a chore that is not done', () => {
    const chore = new ChoreEntity(props());

    chore.reassign('carol');

    expect(chore.assignedToId).toBe('carol');
  });

  it('refuses to reassign a done chore', () => {
    const chore = new ChoreEntity(props({ status: ChoreStatus.done() }));

    expect(() => chore.reassign('carol')).toThrow(InvalidChoreException);
    expect(() => chore.update({ assignedToId: 'carol' })).toThrow(
      InvalidChoreException,
    );
  });

  it('accepts the same assignee on a done chore (form sent as a whole)', () => {
    const chore = new ChoreEntity(props({ status: ChoreStatus.done() }));

    expect(() =>
      chore.update({ assignedToId: 'bob', name: 'Vaisselle' }),
    ).not.toThrow();
    expect(chore.name).toBe('Vaisselle');
  });
});
