'use client';

interface PasswordCriteriaProps {
  value: string;
}

export function validatePasswordRules(password: string) {
  return {
    minLength: password.length >= 12,
    maxBytes: new TextEncoder().encode(password).length <= 72,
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
    rules.maxBytes &&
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
    { label: '72 octets maximum', valid: rules.maxBytes },
    { label: 'Majuscule et minuscule', valid: rules.hasUpper && rules.hasLower },
    { label: 'Au moins un chiffre', valid: rules.hasNumber },
    { label: 'Au moins un caractère spécial', valid: rules.hasSpecial },
  ];

  return (
    <div className="p-3 bg-surface rounded-xl border border-line text-[12.5px] flex flex-col gap-1.5">
      <p className="font-semibold text-ink-strong mb-0.5">Exigences de sécurité :</p>
      {criteria.map((item, idx) => (
        <div key={idx} className="flex items-center gap-2">
          <span
            className={
              item.valid ? 'text-success font-bold' : 'text-ink-faint'
            }
          >
            {item.valid ? '✓' : '○'}
          </span>
          <span className={item.valid ? 'text-ink-strong' : 'text-ink-soft'}>
            {item.label}
          </span>
        </div>
      ))}
    </div>
  );
}
