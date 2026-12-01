import { RecordSecurityAuditLogUseCase } from './record-security-audit-log.usecase';
import { InMemorySecurityAuditRepository } from '../../../infrastructure/repositories/in-memory/security-audit.in-memory.repository';

describe('RecordSecurityAuditLogUseCase', () => {
  it('should create and persist a security audit log', async () => {
    const repo = new InMemorySecurityAuditRepository();
    const useCase = new RecordSecurityAuditLogUseCase(repo);

    await useCase.execute({
      userId: 'u1',
      action: 'LOGIN_SUCCESS',
      ipAddress: '10.0.0.1',
      userAgent: 'Chrome',
    });

    const logs = await repo.findByUserId('u1');
    expect(logs).toHaveLength(1);
    expect(logs[0].userId).toBe('u1');
    expect(logs[0].action).toBe('LOGIN_SUCCESS');
    expect(logs[0].ipAddress).toBe('10.0.0.1');
    expect(logs[0].userAgent).toBe('Chrome');
  });
});

