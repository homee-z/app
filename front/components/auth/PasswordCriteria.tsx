'use client';

interface PasswordCriteriaProps {
  value: string;
}

export function validatePasswordRules(password: string) {
  return {
    minLength: password.length >= 12,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*(),.?":{}|<>_\-+=~`[\]\\/]/.test(password),
  };
}

export function isPasswordValid(password: string): boolean {
  const rules = validatePasswordRules(password);
  return (
    rules.minLength &&
    rules.hasUpper &&
    rules.hasLower &&
    rules.hasNumber &&
    rules.hasSpecial
  );
}

export function PasswordCriteria({ value }: PasswordCriteriaProps) {
  if (!value) return null;

  const rules = validatePasswordRules(value);

  const criteria = [
    { label: 'Au moins 12 caractères', valid: rules.minLength },
    { label: 'Majuscule et minuscule', valid: rules.hasUpper && rules.hasLower },
    { label: 'Au moins un chiffre', valid: rules.hasNumber },
    { label: 'Au moins un caractère spécial', valid: rules.hasSpecial },
  ];

  return (
    <div className="p-3 bg-surface-muted rounded-xl border border-border text-[12.5px] flex flex-col gap-1.5">
      <p className="font-semibold text-text-main mb-0.5">Exigences de sécurité :</p>
      {criteria.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <span
            className={
              item.valid ? 'text-green-600 font-bold' : 'text-neutral-400'
            }
          >
            {item.valid ? '✓' : '○'}
          </span>
          <span className={item.valid ? 'text-text-main' : 'text-text-muted'}>
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
