import { forwardRef, type SelectHTMLAttributes } from 'react';
import { INLINE_FIELD } from '@/components/ui/Input';

/** Liste déroulante au style des champs en ligne, avec chevron. La largeur se règle sur l'enveloppe via wrapperClassName. */
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { wrapperClassName?: string }>(
  ({ className = '', wrapperClassName = '', children, ...props }, ref) => (
    <div className={`relative ${wrapperClassName}`.trim()}>
      <select
        ref={ref}
        className={`w-full appearance-none ${INLINE_FIELD} py-3 pl-3.5 pr-11 text-[14px] ${className}`}
        {...props}
      >
        {children}
      </select>
      <svg
        aria-hidden
        viewBox="0 0 12 8"
        className="pointer-events-none absolute right-4 top-1/2 h-2 w-3 -translate-y-1/2 text-ink-faint"
      >
        <path d="M1 1.5 6 6.5l5-5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  ),
);

Select.displayName = 'Select';
