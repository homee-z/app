import { ListSecurityAuditLogsUseCase } from './list-security-audit-logs.usecase';
import { InMemorySecurityAuditRepository } from '../../../infrastructure/repositories/in-memory/security-audit.in-memory.repository';
import { SecurityAuditLog } from '../../../domain/entities/security-audit-log.entity';

describe('ListSecurityAuditLogsUseCase', () => {
  it('should list security audit logs ordered by creation date', async () => {
    const repo = new InMemorySecurityAuditRepository();
    const useCase = new ListSecurityAuditLogsUseCase(repo);

    await repo.create(
      new SecurityAuditLog({
        id: 'log-1',
        userId: 'u1',
        action: 'LOGIN_SUCCESS',
        ipAddress: '127.0.0.1',
        userAgent: 'Chrome',
        createdAt: new Date('2026-01-01'),
      }),
    );
    await repo.create(
      new SecurityAuditLog({
        id: 'log-2',
        userId: 'u1',
        action: '2FA_ENABLED',
        ipAddress: '127.0.0.1',
        userAgent: 'Chrome',
        createdAt: new Date('2026-01-02'),
      }),
    );
    await repo.create(
      new SecurityAuditLog({
        id: 'log-3',
        userId: 'u2',
        action: 'LOGIN_SUCCESS',
        ipAddress: '127.0.0.1',
        userAgent: 'Firefox',
        createdAt: new Date('2026-01-03'),
      }),
    );

    const result = await useCase.execute('u1');

    expect(result).toHaveLength(2);
    expect(result[0].action).toBe('2FA_ENABLED');
    expect(result[1].action).toBe('LOGIN_SUCCESS');
  });
});

