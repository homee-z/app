'use client';

import { InputHTMLAttributes, ReactNode, forwardRef } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  helperText?: string;
  rightLabelAction?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, rightLabelAction, id, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {(label || rightLabelAction) && (
          <div className="flex items-center justify-between text-[13.5px]">
            {label && (
              <label htmlFor={id} className="font-semibold text-ink-strong">
                {label}
              </label>
            )}
            {rightLabelAction}
          </div>
        )}

        <input
          ref={ref}
          id={id}
          className={`w-full bg-surface border-[1.5px] rounded-xl px-4 py-[13px] text-[15px] leading-[22px] text-ink-strong placeholder:text-ink-faint focus:outline-none focus:border-brand focus:bg-white transition-all ${
            error ? 'border-danger' : 'border-line'
          } ${className}`}
          {...props}
        />

        {error && <span className="text-xs text-danger font-medium">{error}</span>}
        {helperText && !error && (
          <span className="text-[12.5px] text-ink-soft">{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
