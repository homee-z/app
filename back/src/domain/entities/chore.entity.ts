import { DomainError } from '../errors/domain.error';
import { ChoreStatus } from '../value-objects/chore-status.value-object';

export const CHORE_NAME_MAX = 100;
export const CHORE_DESCRIPTION_MAX = 1000;
export const CHORE_TAGS_MAX = 10;
export const CHORE_TAG_MAX = 30;
export const CHORE_REMINDER_OFFSETS = [0, 1440, 2880] as const;

export class InvalidChoreException extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidChoreException';
  }
}

export interface ChoreProps {
  id: string;
  householdId: string;
  createdById: string;
  assignedToId: string;
  name: string;
  description?: string;
  status?: ChoreStatus;
  dueDate: Date;
  tags?: string[];
  reminderId?: string | null;
  createdAt?: Date;
}

export interface UpdateChoreParams {
  name?: string;
  description?: string;
  dueDate?: Date;
  tags?: string[];
  assignedToId?: string;
}

export class ChoreEntity {
  public readonly id: string;
  public readonly householdId: string;
  public readonly createdById: string;
  public assignedToId: string;
  public name: string;
  public description: string;
  public status: ChoreStatus;
  public dueDate: Date;
  public tags: string[];
  public reminderId: string | null;
  public readonly createdAt: Date;

  constructor(props: ChoreProps) {
    this.validateName(props.name);
    this.validateDescription(props.description ?? '');
    this.validateDueDate(props.dueDate);

    this.id = props.id;
    this.householdId = props.householdId;
    this.createdById = props.createdById;
    this.assignedToId = props.assignedToId;
    this.name = props.name.trim();
    this.description = (props.description ?? '').trim();
    this.status = props.status ?? ChoreStatus.todo();
    this.dueDate = props.dueDate;
    this.tags = this.normalizeTags(props.tags ?? []);
    this.reminderId = props.reminderId ?? null;
    this.createdAt = props.createdAt ?? new Date();
  }

  update(params: UpdateChoreParams): void {
    if (params.name !== undefined) {
      this.validateName(params.name);
      this.name = params.name.trim();
    }
    if (params.description !== undefined) {
      this.validateDescription(params.description);
      this.description = params.description.trim();
    }
    if (params.dueDate !== undefined) {
      this.validateDueDate(params.dueDate);
      this.dueDate = params.dueDate;
    }
    if (params.tags !== undefined) {
      this.tags = this.normalizeTags(params.tags);
    }
    if (
      params.assignedToId !== undefined &&
      params.assignedToId !== this.assignedToId
    ) {
      this.reassign(params.assignedToId);
    }
  }

  canChangeStatus(userId: string, isAdmin: boolean): boolean {
    return this.assignedToId === userId || isAdmin;
  }

  changeStatus(status: ChoreStatus): void {
    this.status = status;
  }

  setReminder(reminderId: string | null): void {
    this.reminderId = reminderId;
  }

  reassign(userId: string): void {
    if (this.status.isDone()) {
      throw new InvalidChoreException(
        'Une corvée terminée ne peut pas être réassignée.',
      );
    }
    this.assignedToId = userId;
  }

  private validateName(name: string): void {
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > CHORE_NAME_MAX) {
      throw new InvalidChoreException(
        `Le nom doit contenir entre 1 et ${CHORE_NAME_MAX} caractères.`,
      );
    }
  }

  private validateDescription(description: string): void {
    if (description.trim().length > CHORE_DESCRIPTION_MAX) {
      throw new InvalidChoreException(
        `La description ne peut pas dépasser ${CHORE_DESCRIPTION_MAX} caractères.`,
      );
    }
  }

  private validateDueDate(dueDate: Date): void {
    if (!(dueDate instanceof Date) || Number.isNaN(dueDate.getTime())) {
      throw new InvalidChoreException("La date d'échéance est invalide.");
    }
  }

  private normalizeTags(tags: string[]): string[] {
    const unique = [
      ...new Set(tags.map((tag) => tag.trim()).filter((tag) => tag !== '')),
    ];
    if (unique.length > CHORE_TAGS_MAX) {
      throw new InvalidChoreException(
        `Une corvée ne peut pas avoir plus de ${CHORE_TAGS_MAX} tags.`,
      );
    }
    if (unique.some((tag) => tag.length > CHORE_TAG_MAX)) {
      throw new InvalidChoreException(
        `Un tag ne peut pas dépasser ${CHORE_TAG_MAX} caractères.`,
      );
    }
    return unique;
  }
}
