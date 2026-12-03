import { ISecurityAuditRepository } from '../../repositories/security-audit.repository.interface';
import { SecurityAction } from '../../../domain/entities/security-audit-log.entity';

export interface SecurityAuditLogView {
  id: string;
  action: SecurityAction;
  ipAddress: string;
  userAgent: string;
  createdAt: Date;
}

export class ListSecurityAuditLogsUseCase {
  constructor(private readonly auditRepo: ISecurityAuditRepository) {}

  async execute(userId: string, limit = 20): Promise<SecurityAuditLogView[]> {
    const logs = await this.auditRepo.findByUserId(userId, limit);
    return logs.map((log) => ({
      id: log.id,
      action: log.action,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      createdAt: log.createdAt,
    }));
  }
}

