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
              <label htmlFor={id} className="font-semibold text-text-main">
                {label}
              </label>
            )}
            {rightLabelAction}
          </div>
        )}

        <input
          ref={ref}
          id={id}
          className={`w-full bg-surface-muted border-[1.5px] rounded-xl px-4 py-3 text-[15px] text-text-main placeholder:text-text-subtle focus:outline-none focus:border-brand focus:bg-surface transition-all ${
            error ? 'border-red-400' : 'border-border'
          } ${className}`}
          {...props}
        />

        {error && <span className="text-xs text-red-600 font-medium">{error}</span>}
        {helperText && !error && (
          <span className="text-[12.5px] text-text-muted">{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
