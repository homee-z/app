import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PushSubscription } from '../../../domain/entities/push-subscription.entity';
import { PushSubscriptionRepositoryInterface } from '../../../application/repositories/push-subscription.repository.interface';
import { PushSubscriptionOrmEntity } from './push-subscription.orm-entity';

const toDomain = (orm: PushSubscriptionOrmEntity): PushSubscription =>
  new PushSubscription({
    id: orm.id,
    userId: orm.userId,
    endpoint: orm.endpoint,
    p256dh: orm.p256dh,
    auth: orm.auth,
    createdAt: orm.createdAt,
  });

@Injectable()
export class PushSubscriptionPostgresRepository implements PushSubscriptionRepositoryInterface {
  constructor(
    @InjectRepository(PushSubscriptionOrmEntity)
    private readonly repo: Repository<PushSubscriptionOrmEntity>,
  ) {}

  async findByEndpoint(endpoint: string): Promise<PushSubscription | null> {
    const orm = await this.repo.findOneBy({ endpoint });
    return orm ? toDomain(orm) : null;
  }

  async findByUser(userId: string): Promise<PushSubscription[]> {
    const orms = await this.repo.find({
      where: { userId },
      order: { createdAt: 'ASC' },
    });
    return orms.map(toDomain);
  }

  async save(subscription: PushSubscription): Promise<void> {
    await this.repo.save({
      id: subscription.id,
      userId: subscription.userId,
      endpoint: subscription.endpoint,
      p256dh: subscription.p256dh,
      auth: subscription.auth,
      createdAt: subscription.createdAt,
    });
  }

  async delete(id: string): Promise<void> {
    await this.repo.delete({ id });
  }
}
