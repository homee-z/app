'use client';

import { InputHTMLAttributes, ReactNode, forwardRef, useId } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  helperText?: string;
  rightLabelAction?: ReactNode;
  /**
   * default : champs des pages d'auth.
   * compact : champs des cartes de paramètres (bordure 1px, anneau orange au focus).
   * field   : champ nu, sans libellé ni enveloppe (formulaires en ligne de budget, courses…). Penser à aria-label.
   */
  variant?: 'default' | 'compact' | 'field';
  /** Variante field uniquement. md : px 14 / py 12 / 14px. sm : px 12 / py 8, taille du texte en className. */
  fieldSize?: 'md' | 'sm';
}

/** Style des champs « nus » (input, select) des formulaires en ligne. */
export const INLINE_FIELD = 'rounded-[10px] border-[1.5px] border-line bg-surface text-ink outline-none focus:border-brand';
const INLINE_FIELD_SIZE = { md: 'px-3.5 py-3 text-[14px]', sm: 'px-3 py-2' };

const LABEL_CLASS: Record<'default' | 'compact', string> = {
  default: 'font-semibold text-ink-strong',
  compact: 'text-[13px] font-semibold text-ink',
};

const FIELD_CLASS: Record<'default' | 'compact', (error: boolean) => string> = {
  default: (error: boolean) =>
    `w-full bg-surface border-[1.5px] rounded-xl px-4 py-[13px] text-[15px] leading-[22px] text-ink-strong placeholder:text-ink-faint focus:outline-none focus:bg-white transition-all disabled:cursor-not-allowed disabled:opacity-60 ${
      error ? 'border-danger' : 'border-line focus:border-brand'
    }`,
  compact: (error: boolean) =>
    `w-full rounded-[10px] border bg-surface px-3.5 py-3 text-sm text-black focus:outline-none focus:ring-2 focus:ring-brand sm:text-[14.5px] ${
      error ? 'border-danger' : 'border-line'
    }`,
};

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, rightLabelAction, variant = 'default', fieldSize = 'md', id, className = '', 'aria-describedby': describedBy, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const ariaDescribedBy = [describedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined;

    if (variant === 'field') {
      return (
        <input
          ref={ref}
          id={id}
          className={`${INLINE_FIELD} ${INLINE_FIELD_SIZE[fieldSize]} ${className}`}
          aria-describedby={describedBy}
          {...props}
        />
      );
    }

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {(label || rightLabelAction) && (
          <div className="flex items-center justify-between text-[13.5px]">
            {label && (
              <label htmlFor={inputId} className={LABEL_CLASS[variant]}>
                {label}
              </label>
            )}
            {rightLabelAction}
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          className={`${FIELD_CLASS[variant](Boolean(error))} ${className}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={ariaDescribedBy}
          {...props}
        />

        {error && (
          <span id={errorId} role="alert" className="text-[12.5px] font-medium text-danger">
            {error}
          </span>
        )}
        {helperText && !error && (
          <span className="text-[12.5px] text-ink-soft">{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
