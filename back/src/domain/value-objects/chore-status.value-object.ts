import { DomainError } from '../errors/domain.error';

export const CHORE_STATUSES = ['todo', 'in_progress', 'done'] as const;
export type ChoreStatusValue = (typeof CHORE_STATUSES)[number];

export class InvalidChoreStatusException extends DomainError {
  constructor(value: string) {
    super(`Le statut "${value}" est invalide.`);
    this.name = 'InvalidChoreStatusException';
  }
}

export class ChoreStatus {
  public readonly value: ChoreStatusValue;

  constructor(value: string) {
    if (!ChoreStatus.isValid(value)) {
      throw new InvalidChoreStatusException(value);
    }
    this.value = value;
  }

  static todo(): ChoreStatus {
    return new ChoreStatus('todo');
  }

  static inProgress(): ChoreStatus {
    return new ChoreStatus('in_progress');
  }

  static done(): ChoreStatus {
    return new ChoreStatus('done');
  }

  static isValid(value: string): value is ChoreStatusValue {
    return (CHORE_STATUSES as readonly string[]).includes(value);
  }

  isDone(): boolean {
    return this.value === 'done';
  }

  equals(other: ChoreStatus): boolean {
    if (!other) return false;
    return this.value === other.value;
  }
}
