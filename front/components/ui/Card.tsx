import type { ComponentPropsWithoutRef, ElementType } from 'react';

type Breakpoint = 'sm' | 'lg';

const CARD: Record<Breakpoint, string> = {
  sm: 'rounded-[18px] bg-white p-5 sm:rounded-[20px] sm:p-7',
  lg: 'rounded-[18px] bg-white p-5 lg:rounded-[20px] lg:p-7',
};

type CardProps<T extends ElementType> = {
  as?: T;
  breakpoint?: Breakpoint;
  className?: string;
} & Omit<ComponentPropsWithoutRef<T>, 'as' | 'className'>;

export function Card<T extends ElementType = 'section'>({ as, breakpoint = 'lg', className = '', ...rest }: CardProps<T>) {
  const Tag: ElementType = as ?? 'section';
  return <Tag className={`${CARD[breakpoint]} ${className}`.trim()} {...rest} />;
}

const TITLE_BASE = 'font-display text-[15px] font-extrabold text-ink';
const TITLE: Record<Breakpoint, string> = {
  sm: `${TITLE_BASE} sm:text-base`,
  lg: `${TITLE_BASE} lg:text-[16px]`,
};

type CardTitleProps = ComponentPropsWithoutRef<'h2'> & {
  breakpoint?: Breakpoint | false;
};

export function CardTitle({ breakpoint = 'lg', className = '', ...rest }: CardTitleProps) {
  return <h2 className={`${breakpoint ? TITLE[breakpoint] : TITLE_BASE} ${className}`.trim()} {...rest} />;
}
