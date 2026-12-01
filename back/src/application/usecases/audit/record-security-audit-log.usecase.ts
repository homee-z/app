import { randomUUID } from 'crypto';
import { ISecurityAuditRepository } from '../../repositories/security-audit.repository.interface';
import {
  SecurityAction,
  SecurityAuditLog,
} from '../../../domain/entities/security-audit-log.entity';

export interface RecordSecurityAuditLogCommand {
  userId: string;
  action: SecurityAction;
  ipAddress: string;
  userAgent: string;
}

export class RecordSecurityAuditLogUseCase {
  constructor(private readonly auditRepo: ISecurityAuditRepository) {}

  async execute(command: RecordSecurityAuditLogCommand): Promise<void> {
    const log = new SecurityAuditLog({
      id: randomUUID(),
      userId: command.userId,
      action: command.action,
      ipAddress: command.ipAddress || '127.0.0.1',
      userAgent: command.userAgent || 'Inconnu',
      createdAt: new Date(),
    });
    await this.auditRepo.create(log);
  }
}

