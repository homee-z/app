import type { ButtonHTMLAttributes } from 'react';

type SwitchProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onChange' | 'role'> & {
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/** Interrupteur on/off. Lier un libellé avec aria-labelledby ou aria-label. */
export function Switch({ checked, onChange, className = '', ...rest }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex h-[22px] w-[38px] items-center rounded-full p-[3px] transition-colors disabled:opacity-50 ${
        checked ? 'justify-end bg-brand' : 'justify-start bg-line'
      } ${className}`}
      {...rest}
    >
      <span className="size-4 rounded-full bg-white" />
    </button>
  );
}
