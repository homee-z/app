import { SecurityAuditLog } from './security-audit-log.entity';

describe('SecurityAuditLog', () => {
  it('should initialize security audit log entry', () => {
    const log = new SecurityAuditLog({
      id: 'log-1',
      userId: 'user-1',
      action: 'LOGIN_SUCCESS',
      ipAddress: '127.0.0.1',
      userAgent: 'Chrome',
    });

    expect(log.id).toBe('log-1');
    expect(log.userId).toBe('user-1');
    expect(log.action).toBe('LOGIN_SUCCESS');
    expect(log.ipAddress).toBe('127.0.0.1');
    expect(log.userAgent).toBe('Chrome');
    expect(log.createdAt).toBeInstanceOf(Date);
  });
});

