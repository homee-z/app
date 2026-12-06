import {
  ChoreStatus,
  InvalidChoreStatusException,
} from './chore-status.value-object';

describe('ChoreStatus', () => {
  it.each(['todo', 'in_progress', 'done'])('accepts "%s"', (value) => {
    expect(new ChoreStatus(value).value).toBe(value);
  });

  it.each(['', 'DONE', 'late', 'in progress'])('rejects "%s"', (value) => {
    expect(() => new ChoreStatus(value)).toThrow(InvalidChoreStatusException);
  });

  it('exposes named constructors', () => {
    expect(ChoreStatus.todo().value).toBe('todo');
    expect(ChoreStatus.inProgress().value).toBe('in_progress');
    expect(ChoreStatus.done().value).toBe('done');
  });

  it('knows when the chore is done', () => {
    expect(ChoreStatus.done().isDone()).toBe(true);
    expect(ChoreStatus.todo().isDone()).toBe(false);
  });

  it('compares by value', () => {
    expect(ChoreStatus.todo().equals(new ChoreStatus('todo'))).toBe(true);
    expect(ChoreStatus.todo().equals(ChoreStatus.done())).toBe(false);
  });
});
