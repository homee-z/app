'use client';

import { ReactNode } from 'react';
import Link from 'next/link';

interface AuthLayoutProps {
  children: ReactNode;
  pitchTitle?: string;
  pitchSubtitle?: string;
}

export function AuthLayout({
  children,
  pitchTitle = 'Organisez votre foyer, ensemble.',
  pitchSubtitle = 'La vie de famille, simplifiée au quotidien.',
}: AuthLayoutProps) {
  return (
    <div className="min-h-screen w-full flex bg-surface-muted text-text-main">
      <aside className="hidden lg:flex flex-col justify-between w-[480px] xl:w-[520px] bg-brand p-12 xl:p-16 relative overflow-hidden shrink-0 select-none text-white">
        <div
          className="absolute -left-20 -top-24 size-[340px] pointer-events-none rounded-[50%] bg-white/10 blur-[1px]"
          aria-hidden="true"
        />
        <div
          className="absolute -right-24 bottom-[-100px] size-[380px] pointer-events-none rounded-[50%] bg-white/[0.08] blur-[1px]"
          aria-hidden="true"
        />

        <Link
          href="/"
          className="relative z-10 flex items-center font-extrabold text-[28px] tracking-tight text-white hover:opacity-95 transition-opacity"
        >
          <span>Homee</span>
          <span className="text-white/70">&apos;z</span>
        </Link>

        <div className="relative z-10 flex flex-col gap-3 max-w-[380px]">
          <h2 className="font-bold text-[32px] leading-[1.2] text-white">
            {pitchTitle}
          </h2>
          <p className="text-[16px] text-white/85 leading-relaxed">
            {pitchSubtitle}
          </p>
        </div>
      </aside>

      <main className="flex-1 flex flex-col items-center justify-center p-6 sm:p-10 relative">
        <div className="lg:hidden w-full max-w-[420px] mb-8 flex justify-center">
          <Link href="/" className="font-extrabold text-[24px] tracking-tight text-text-main">
            <span>Homee</span>
            <span className="text-brand">&apos;z</span>
          </Link>
        </div>

        <div className="w-full max-w-[420px] bg-surface lg:bg-transparent p-8 sm:p-10 lg:p-0 rounded-3xl lg:rounded-none shadow-sm lg:shadow-none border border-border lg:border-none">
          {children}
        </div>
      </main>
    </div>
  );
}
