import { ISecurityAuditRepository } from '../../../application/repositories/security-audit.repository.interface';
import { SecurityAuditLog } from '../../../domain/entities/security-audit-log.entity';

export class InMemorySecurityAuditRepository
  implements ISecurityAuditRepository
{
  private logs: SecurityAuditLog[] = [];

  async create(log: SecurityAuditLog): Promise<void> {
    this.logs.push(log);
  }

  async findByUserId(
    userId: string,
    limit = 20,
  ): Promise<SecurityAuditLog[]> {
    return this.logs
      .filter((l) => l.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit);
  }
}

