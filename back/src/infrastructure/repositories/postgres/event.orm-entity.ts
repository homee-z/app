import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { EVENT_NAME_MAX } from '../../../domain/entities/event.entity';
import { HouseholdOrmEntity } from './household.orm-entity';
import { UserOrmEntity } from './user.orm-entity';

@Entity('events')
@Index('IDX_events_household_start', ['householdId', 'startDate'])
export class EventOrmEntity {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_events_id' })
  id: string;

  @Column({ name: 'household_id', type: 'uuid' })
  householdId: string;

  @Column({ name: 'created_by_id', type: 'uuid' })
  createdById: string;

  @Column({ name: 'assigned_to_id', type: 'uuid' })
  assignedToId: string;

  @Column({ type: 'varchar', length: EVENT_NAME_MAX })
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({ name: 'start_date', type: 'timestamptz' })
  startDate: Date;

  @Column({ name: 'end_date', type: 'timestamptz' })
  endDate: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => HouseholdOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'household_id',
    foreignKeyConstraintName: 'FK_events_household_id',
  })
  household?: HouseholdOrmEntity;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'created_by_id',
    foreignKeyConstraintName: 'FK_events_created_by_id',
  })
  createdBy?: UserOrmEntity;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'assigned_to_id',
    foreignKeyConstraintName: 'FK_events_assigned_to_id',
  })
  assignedTo?: UserOrmEntity;
}
