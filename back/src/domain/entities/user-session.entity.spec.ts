import { UserSession } from './user-session.entity';

describe('UserSession', () => {
  it('should initialize active session with default dates and revoked status', () => {
    const session = new UserSession({
      id: 'session-1',
      userId: 'user-1',
      userAgent: 'Mozilla/5.0 Chrome/120.0',
      ipAddress: '127.0.0.1',
    });

    expect(session.id).toBe('session-1');
    expect(session.userId).toBe('user-1');
    expect(session.userAgent).toBe('Mozilla/5.0 Chrome/120.0');
    expect(session.ipAddress).toBe('127.0.0.1');
    expect(session.isRevoked).toBe(false);
    expect(session.isActive()).toBe(true);
    expect(session.createdAt).toBeInstanceOf(Date);
    expect(session.lastActiveAt).toBeInstanceOf(Date);
  });

  it('should revoke session', () => {
    const session = new UserSession({
      id: 'session-1',
      userId: 'user-1',
      userAgent: 'Safari',
      ipAddress: '192.168.1.1',
    });

    session.revoke();
    expect(session.isRevoked).toBe(true);
    expect(session.isActive()).toBe(false);
  });

  it('should update lastActiveAt', () => {
    const past = new Date(Date.now() - 10000);
    const session = new UserSession({
      id: 'session-1',
      userId: 'user-1',
      userAgent: 'Firefox',
      ipAddress: '10.0.0.1',
      lastActiveAt: past,
    });

    session.updateActivity();
    expect(session.lastActiveAt.getTime()).toBeGreaterThan(past.getTime());
  });
});

