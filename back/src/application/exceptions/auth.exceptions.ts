import { DomainError } from '../../domain/errors/domain.error';
import { ConflictError } from '../../domain/errors/conflict.error';
import { NotFoundError } from '../../domain/errors/not-found.error';

export class UserAlreadyExistsException extends ConflictError {
  constructor(email: string) {
    super(`Un compte avec l'adresse email "${email}" existe déjà.`);
    this.name = 'UserAlreadyExistsException';
  }
}

export class WeakPasswordException extends DomainError {
  constructor(message?: string) {
    super(
      message ??
        'Le mot de passe doit comporter au minimum 12 caractères et inclure au moins une majuscule, une minuscule, un chiffre et un caractère spécial.',
    );
    this.name = 'WeakPasswordException';
  }
}

export class PasswordReuseException extends DomainError {
  constructor() {
    super(
      'Le nouveau mot de passe ne peut pas être identique à votre mot de passe actuel.',
    );
    this.name = 'PasswordReuseException';
  }
}

export class InvalidCredentialsException extends DomainError {
  constructor() {
    super('Identifiants incorrects (email ou mot de passe invalide).');
    this.name = 'InvalidCredentialsException';
  }
}

export class AccountLockedException extends DomainError {
  constructor(minutesRemaining: number) {
    super(
      `Compte temporairement verrouillé pour des raisons de sécurité suite à 5 tentatives infructueuses. Veuillez réessayer dans ${minutesRemaining} minute(s).`,
    );
    this.name = 'AccountLockedException';
  }
}

export class UserNotFoundException extends NotFoundError {
  constructor(identifier: string) {
    super(`Utilisateur "${identifier}" introuvable.`);
    this.name = 'UserNotFoundException';
  }
}

export class InvalidTwoFactorCodeException extends DomainError {
  constructor() {
    super('Le code à 6 chiffres est invalide ou a expiré.');
    this.name = 'InvalidTwoFactorCodeException';
  }
}

export class InvalidOrExpiredTokenException extends DomainError {
  constructor() {
    super('Ce lien est invalide, expiré ou a déjà été utilisé.');
    this.name = 'InvalidOrExpiredTokenException';
  }
}

export class EmailNotVerifiedException extends DomainError {
  constructor() {
    super(
      'Veuillez confirmer votre adresse email avant de vous connecter.',
    );
    this.name = 'EmailNotVerifiedException';
  }
}

export class PasswordExpiredException extends DomainError {
  constructor() {
    super(
      'Votre mot de passe a expiré (plus de 60 jours). Veuillez le réinitialiser.',
    );
    this.name = 'PasswordExpiredException';
  }
}

export class GoogleAccountAlreadyLinkedException extends ConflictError {
  constructor() {
    super('Ce compte Google est déjà associé à un autre utilisateur.');
    this.name = 'GoogleAccountAlreadyLinkedException';
  }
}
