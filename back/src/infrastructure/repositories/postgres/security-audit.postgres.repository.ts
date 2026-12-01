import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ISecurityAuditRepository } from '../../../application/repositories/security-audit.repository.interface';
import { SecurityAuditLog } from '../../../domain/entities/security-audit-log.entity';
import { SecurityAuditLogOrmEntity } from './security-audit-log.orm-entity';

@Injectable()
export class PostgresSecurityAuditRepository
  implements ISecurityAuditRepository
{
  constructor(
    @InjectRepository(SecurityAuditLogOrmEntity)
    private readonly repo: Repository<SecurityAuditLogOrmEntity>,
  ) {}

  private toDomain(orm: SecurityAuditLogOrmEntity): SecurityAuditLog {
    return new SecurityAuditLog({
      id: orm.id,
      userId: orm.userId,
      action: orm.action,
      ipAddress: orm.ipAddress,
      userAgent: orm.userAgent,
      createdAt: orm.createdAt,
    });
  }

  async create(log: SecurityAuditLog): Promise<void> {
    const orm = this.repo.create({
      id: log.id,
      userId: log.userId,
      action: log.action,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      createdAt: log.createdAt,
    });
    await this.repo.save(orm);
  }

  async findByUserId(
    userId: string,
    limit = 20,
  ): Promise<SecurityAuditLog[]> {
    const orms = await this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      take: limit,
    });
    return orms.map((orm) => this.toDomain(orm));
  }
}

