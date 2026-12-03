import { SecurityAuditLog } from '../../domain/entities/security-audit-log.entity';

export const SECURITY_AUDIT_REPOSITORY = Symbol('SECURITY_AUDIT_REPOSITORY');

export interface ISecurityAuditRepository {
  create(log: SecurityAuditLog): Promise<void>;
  findByUserId(userId: string, limit?: number): Promise<SecurityAuditLog[]>;
}

