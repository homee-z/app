import { DomainError } from '../errors/domain.error';

export const EVENT_NAME_MAX = 100;
export const EVENT_DESCRIPTION_MAX = 1000;

export class InvalidEventException extends DomainError {
  constructor(message: string) {
    super(message);
    this.name = 'InvalidEventException';
  }
}

export interface EventProps {
  id: string;
  householdId: string;
  createdById: string;
  assignedToId: string;
  name: string;
  description?: string;
  startDate: Date;
  endDate: Date;
  createdAt?: Date;
}

export interface UpdateEventParams {
  name?: string;
  description?: string;
  startDate?: Date;
  endDate?: Date;
  assignedToId?: string;
}

export class EventEntity {
  public readonly id: string;
  public readonly householdId: string;
  public readonly createdById: string;
  public assignedToId: string;
  public name: string;
  public description: string;
  public startDate: Date;
  public endDate: Date;
  public readonly createdAt: Date;

  constructor(props: EventProps) {
    this.validateName(props.name);
    this.validateDescription(props.description ?? '');
    this.validatePeriod(props.startDate, props.endDate);

    this.id = props.id;
    this.householdId = props.householdId;
    this.createdById = props.createdById;
    this.assignedToId = props.assignedToId;
    this.name = props.name.trim();
    this.description = (props.description ?? '').trim();
    this.startDate = props.startDate;
    this.endDate = props.endDate;
    this.createdAt = props.createdAt ?? new Date();
  }

  update(params: UpdateEventParams): void {
    if (params.name !== undefined) {
      this.validateName(params.name);
    }
    if (params.description !== undefined) {
      this.validateDescription(params.description);
    }
    const startDate = params.startDate ?? this.startDate;
    const endDate = params.endDate ?? this.endDate;
    this.validatePeriod(startDate, endDate);

    if (params.name !== undefined) this.name = params.name.trim();
    if (params.description !== undefined) {
      this.description = params.description.trim();
    }
    if (params.assignedToId !== undefined) {
      this.assignedToId = params.assignedToId;
    }
    this.startDate = startDate;
    this.endDate = endDate;
  }

  private validateName(name: string): void {
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > EVENT_NAME_MAX) {
      throw new InvalidEventException(
        `Le nom doit contenir entre 1 et ${EVENT_NAME_MAX} caractères.`,
      );
    }
  }

  private validateDescription(description: string): void {
    if (description.trim().length > EVENT_DESCRIPTION_MAX) {
      throw new InvalidEventException(
        `La description ne peut pas dépasser ${EVENT_DESCRIPTION_MAX} caractères.`,
      );
    }
  }

  private validatePeriod(startDate: Date, endDate: Date): void {
    if (!this.isValidDate(startDate) || !this.isValidDate(endDate)) {
      throw new InvalidEventException(
        'Les dates de l’événement sont invalides.',
      );
    }
    if (endDate.getTime() < startDate.getTime()) {
      throw new InvalidEventException(
        'La fin de l’événement doit être après son début.',
      );
    }
  }

  private isValidDate(date: Date): boolean {
    return date instanceof Date && !Number.isNaN(date.getTime());
  }
}
