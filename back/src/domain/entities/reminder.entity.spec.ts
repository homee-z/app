import {
  InvalidReminderException,
  ReminderEntity,
  ReminderProps,
  nextOccurrence,
} from './reminder.entity';

const props = (overrides: Partial<ReminderProps> = {}): ReminderProps => ({
  id: 'reminder-1',
  householdId: 'household-1',
  createdById: 'user-1',
  title: 'Sortir les poubelles',
  remindAt: new Date('2026-12-08T19:00:00Z'),
  recipientIds: ['user-1'],
  ...overrides,
});

describe('ReminderEntity', () => {
  it('creates a one-time reminder by default and trims the title', () => {
    const reminder = new ReminderEntity(props({ title: '  Payer le loyer  ' }));

    expect(reminder.title).toBe('Payer le loyer');
    expect(reminder.recurrence).toBe('none');
    expect(reminder.isCompleted).toBe(false);
    expect(reminder.lastSentAt).toBeNull();
  });

  it('rejects an empty or too long title', () => {
    expect(() => new ReminderEntity(props({ title: '   ' }))).toThrow(
      InvalidReminderException,
    );
    expect(() => new ReminderEntity(props({ title: 'a'.repeat(201) }))).toThrow(
      InvalidReminderException,
    );
  });

  it('rejects an invalid date', () => {
    expect(
      () => new ReminderEntity(props({ remindAt: new Date('nope') })),
    ).toThrow(InvalidReminderException);
  });

  it('requires at least one recipient and removes duplicates', () => {
    expect(() => new ReminderEntity(props({ recipientIds: [] }))).toThrow(
      InvalidReminderException,
    );

    const reminder = new ReminderEntity(
      props({ recipientIds: ['user-1', 'user-2', 'user-1'] }),
    );
    expect(reminder.recipientIds).toEqual(['user-1', 'user-2']);
  });

  it('is due when its date has passed and it is not completed', () => {
    const reminder = new ReminderEntity(props());

    expect(reminder.isDue(new Date('2026-12-08T18:59:59Z'))).toBe(false);
    expect(reminder.isDue(new Date('2026-12-08T19:00:00Z'))).toBe(true);

    reminder.update({ isCompleted: true });
    expect(reminder.isDue(new Date('2026-12-09T00:00:00Z'))).toBe(false);
  });

  it('completes a one-time reminder once sent', () => {
    const reminder = new ReminderEntity(props());
    const now = new Date('2026-12-08T19:00:30Z');

    reminder.markSent(now);

    expect(reminder.isCompleted).toBe(true);
    expect(reminder.lastSentAt).toEqual(now);
  });

  it('moves a recurring reminder to its next date once sent', () => {
    const reminder = new ReminderEntity(props({ recurrence: 'weekly' }));

    reminder.markSent(new Date('2026-12-08T19:00:30Z'));

    expect(reminder.isCompleted).toBe(false);
    expect(reminder.remindAt).toEqual(new Date('2026-12-15T19:00:00Z'));
  });

  it('skips the dates missed while the server was down', () => {
    const reminder = new ReminderEntity(props({ recurrence: 'daily' }));

    reminder.markSent(new Date('2026-12-11T08:00:00Z'));

    expect(reminder.remindAt).toEqual(new Date('2026-12-11T19:00:00Z'));
  });

  it('reactivates a completed reminder when it is rescheduled', () => {
    const reminder = new ReminderEntity(props({ isCompleted: true }));

    reminder.update({ remindAt: new Date('2026-12-20T09:00:00Z') });

    expect(reminder.isCompleted).toBe(false);
  });

  it('notifies ahead of time with notifyBeforeMinutes', () => {
    const reminder = new ReminderEntity(props({ notifyBeforeMinutes: 60 }));

    expect(reminder.notifyAt()).toEqual(new Date('2026-12-08T18:00:00Z'));
    expect(reminder.isDue(new Date('2026-12-08T17:59:59Z'))).toBe(false);
    expect(reminder.isDue(new Date('2026-12-08T18:00:00Z'))).toBe(true);
  });

  it('rejects a negative or too long notice', () => {
    expect(
      () => new ReminderEntity(props({ notifyBeforeMinutes: -1 })),
    ).toThrow(InvalidReminderException);
    expect(
      () => new ReminderEntity(props({ notifyBeforeMinutes: 5 * 7 * 24 * 60 })),
    ).toThrow(InvalidReminderException);
  });

  it('moves a recurring reminder until its next notice is in the future', () => {
    const reminder = new ReminderEntity(
      props({ recurrence: 'daily', notifyBeforeMinutes: 24 * 60 }),
    );

    // Prévenu la veille (7 déc. 19 h) pour le 8 : la suivante est le 9, prévenue le 8 à 19 h.
    reminder.markSent(new Date('2026-12-07T19:00:30Z'));

    expect(reminder.remindAt).toEqual(new Date('2026-12-09T19:00:00Z'));
  });

  it('is never due while paused', () => {
    const reminder = new ReminderEntity(props({ isPaused: true }));

    expect(reminder.isDue(new Date('2026-12-10T00:00:00Z'))).toBe(false);
  });

  it('skips the dates missed during a pause when resumed', () => {
    const reminder = new ReminderEntity(
      props({ recurrence: 'weekly', isPaused: true }),
    );

    reminder.update({ isPaused: false }, new Date('2026-12-20T12:00:00Z'));

    expect(reminder.isPaused).toBe(false);
    expect(reminder.remindAt).toEqual(new Date('2026-12-22T19:00:00Z'));
  });
});

describe('nextOccurrence', () => {
  it('adds a day, a week or a month', () => {
    const date = new Date('2026-12-08T19:00:00Z');

    expect(nextOccurrence(date, 'daily')).toEqual(
      new Date('2026-12-09T19:00:00Z'),
    );
    expect(nextOccurrence(date, 'weekly')).toEqual(
      new Date('2026-12-15T19:00:00Z'),
    );
    expect(nextOccurrence(date, 'monthly')).toEqual(
      new Date('2027-01-08T19:00:00Z'),
    );
  });

  it('keeps the last day of the month for short months', () => {
    expect(nextOccurrence(new Date('2027-01-31T08:00:00Z'), 'monthly')).toEqual(
      new Date('2027-02-28T08:00:00Z'),
    );
  });

  it('repeats every year, 29 February becoming 28', () => {
    expect(nextOccurrence(new Date('2026-12-08T19:00:00Z'), 'yearly')).toEqual(
      new Date('2027-12-08T19:00:00Z'),
    );
    expect(nextOccurrence(new Date('2028-02-29T08:00:00Z'), 'yearly')).toEqual(
      new Date('2029-02-28T08:00:00Z'),
    );
  });

  it('does not change the date it receives', () => {
    const date = new Date('2026-12-08T19:00:00Z');
    nextOccurrence(date, 'daily');
    expect(date).toEqual(new Date('2026-12-08T19:00:00Z'));
  });
});
