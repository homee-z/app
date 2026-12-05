'use client';

import { InputHTMLAttributes, ReactNode, forwardRef, useId } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string | null;
  helperText?: string;
  rightLabelAction?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, rightLabelAction, id, className = '', 'aria-describedby': describedBy, ...props }, ref) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const errorId = `${inputId}-error`;
    const ariaDescribedBy = [describedBy, error ? errorId : undefined].filter(Boolean).join(' ') || undefined;

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {(label || rightLabelAction) && (
          <div className="flex items-center justify-between text-[13.5px]">
            {label && (
              <label htmlFor={inputId} className="font-semibold text-ink-900">
                {label}
              </label>
            )}
            {rightLabelAction}
          </div>
        )}

        <input
          ref={ref}
          id={inputId}
          className={`w-full rounded-[10px] border-[1.5px] bg-sand-50 px-3.5 py-3 text-[14.5px] text-ink-900 placeholder:text-ink-200 transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
            error ? 'border-red-500' : 'border-sand-300 focus:border-orange-500'
          } ${className}`}
          aria-describedby={ariaDescribedBy}
          {...props}
        />

        {error && (
          <span id={errorId} role="alert" className="text-[12.5px] font-medium text-red-500">
            {error}
          </span>
        )}
        {helperText && !error && (
          <span className="text-[12.5px] text-ink-400">{helperText}</span>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';
