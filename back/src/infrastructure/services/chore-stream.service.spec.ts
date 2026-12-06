import { ChoreEvent } from '../../application/services/chore-events.interface';
import { ChoreStreamService } from './chore-stream.service';

const deleted = (householdId: string, choreId = 'chore-1'): ChoreEvent => ({
  type: 'deleted',
  householdId,
  choreId,
});

describe('ChoreStreamService', () => {
  let service: ChoreStreamService;

  beforeEach(() => {
    service = new ChoreStreamService();
  });

  it('sends an event to the listeners of its household only', () => {
    const inHousehold = jest.fn();
    const elsewhere = jest.fn();
    service.subscribe('household-1', inHousehold);
    service.subscribe('household-2', elsewhere);

    service.publish(deleted('household-1'));

    expect(inHousehold).toHaveBeenCalledWith(deleted('household-1'));
    expect(elsewhere).not.toHaveBeenCalled();
  });

  it('stops sending events after unsubscribe', () => {
    const listener = jest.fn();
    const unsubscribe = service.subscribe('household-1', listener);

    unsubscribe();
    service.publish(deleted('household-1'));

    expect(listener).not.toHaveBeenCalled();
    expect(service.listenerCount('household-1')).toBe(0);
  });

  it('keeps notifying other listeners when one of them fails', () => {
    const failing = jest.fn(() => {
      throw new Error('connexion fermée');
    });
    const working = jest.fn();
    service.subscribe('household-1', failing);
    service.subscribe('household-1', working);

    expect(() => service.publish(deleted('household-1'))).not.toThrow();
    expect(working).toHaveBeenCalled();
  });

  it('does nothing when nobody listens', () => {
    expect(() => service.publish(deleted('household-1'))).not.toThrow();
  });
});
