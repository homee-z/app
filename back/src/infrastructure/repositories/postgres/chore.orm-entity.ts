import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import {
  CHORE_STATUSES,
  type ChoreStatusValue,
} from '../../../domain/value-objects/chore-status.value-object';
import { CHORE_NAME_MAX } from '../../../domain/entities/chore.entity';
import { HouseholdOrmEntity } from './household.orm-entity';
import { ReminderOrmEntity } from './reminder.orm-entity';
import { UserOrmEntity } from './user.orm-entity';

@Entity('chores')
export class ChoreOrmEntity {
  @PrimaryColumn({ type: 'uuid', primaryKeyConstraintName: 'PK_chores_id' })
  id: string;

  @Index('IDX_chores_household_id')
  @Column({ name: 'household_id', type: 'uuid' })
  householdId: string;

  @Column({ name: 'created_by_id', type: 'uuid' })
  createdById: string;

  @Column({ name: 'assigned_to_id', type: 'uuid' })
  assignedToId: string;

  @Column({ type: 'varchar', length: CHORE_NAME_MAX })
  name: string;

  @Column({ type: 'text', default: '' })
  description: string;

  @Column({
    type: 'enum',
    enum: CHORE_STATUSES,
    enumName: 'chore_status',
    default: 'todo',
  })
  status: ChoreStatusValue;

  @Column({ name: 'due_date', type: 'timestamptz' })
  dueDate: Date;

  @Column({ type: 'text', array: true, default: '{}' })
  tags: string[];

  @Column({ name: 'reminder_id', type: 'uuid', nullable: true })
  reminderId: string | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @ManyToOne(() => HouseholdOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'household_id',
    foreignKeyConstraintName: 'FK_chores_household_id',
  })
  household?: HouseholdOrmEntity;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'created_by_id',
    foreignKeyConstraintName: 'FK_chores_created_by_id',
  })
  createdBy?: UserOrmEntity;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'assigned_to_id',
    foreignKeyConstraintName: 'FK_chores_assigned_to_id',
  })
  assignedTo?: UserOrmEntity;

  @ManyToOne(() => ReminderOrmEntity, { onDelete: 'SET NULL' })
  @JoinColumn({
    name: 'reminder_id',
    foreignKeyConstraintName: 'FK_chores_reminder_id',
  })
  reminder?: ReminderOrmEntity | null;
}
