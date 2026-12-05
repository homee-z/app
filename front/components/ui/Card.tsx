import type { ComponentPropsWithoutRef, ElementType } from 'react';

/** Point de rupture à partir duquel la carte passe en grand format (rayon 20px, padding 28px). */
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

/** Carte blanche des pages de l'app (paramètres, budget, courses…). `as` permet d'en faire une section, un div ou un form. */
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
  /** false : taille fixe de 15px quel que soit l'écran. */
  breakpoint?: Breakpoint | false;
};

export function CardTitle({ breakpoint = 'lg', className = '', ...rest }: CardTitleProps) {
  return <h2 className={`${breakpoint ? TITLE[breakpoint] : TITLE_BASE} ${className}`.trim()} {...rest} />;
}
