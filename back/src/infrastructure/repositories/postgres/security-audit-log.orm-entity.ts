import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryColumn,
} from 'typeorm';
import { SecurityAction } from '../../../domain/entities/security-audit-log.entity';

@Entity('security_audit_logs')
export class SecurityAuditLogOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ type: 'varchar' })
  action: SecurityAction;

  @Column({ name: 'ip_address', type: 'varchar', default: '' })
  ipAddress: string;

  @Column({ name: 'user_agent', type: 'text', default: '' })
  userAgent: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}

