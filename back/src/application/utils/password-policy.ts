import { WeakPasswordException } from '../exceptions/auth.exceptions';

export function validatePasswordPolicy(password: string): void {
  if (!password || password.length < 12) {
    throw new WeakPasswordException(
      'Le mot de passe doit comporter au minimum 12 caractères.',
    );
  }

  if (Buffer.byteLength(password, 'utf8') > 72) {
    throw new WeakPasswordException(
      'Le mot de passe ne doit pas dépasser 72 octets.',
    );
  }

  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\/]/.test(password);

  if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecialChar) {
    throw new WeakPasswordException();
  }
}

