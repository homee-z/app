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
    <div className="min-h-screen w-full flex bg-white text-ink">
      <aside className="hidden lg:flex flex-col justify-between w-[480px] xl:w-[520px] bg-brand p-12 xl:p-16 relative overflow-hidden shrink-0 select-none text-white">
        <div
          className="absolute -left-20 -top-[100px] size-[340px] pointer-events-none bg-white/[0.08] rounded-tl-[263px] rounded-tr-[246px] rounded-br-[102px] rounded-bl-[238px]"
          aria-hidden="true"
        />
        <div
          className="absolute -right-[100px] -bottom-[140px] size-[380px] pointer-events-none bg-white/[0.06] rounded-tl-[114px] rounded-tr-[266px] rounded-br-[95px] rounded-bl-[285px]"
          aria-hidden="true"
        />

        <Link
          href="/"
          className="relative z-10 inline-flex items-center w-fit font-display font-extrabold text-[26px] tracking-tight text-white hover:opacity-95 transition-opacity"
        >
          <span>Homee</span>
          <span className="text-white/70">&apos;z</span>
        </Link>

        <div className="relative z-10 flex flex-col gap-3 max-w-[392px]">
          <h2 className="font-display font-bold text-[30px] leading-[39px] text-white">
            {pitchTitle}
          </h2>
          <p className="text-[16px] text-white/85 leading-[25px]">
            {pitchSubtitle}
          </p>
        </div>
      </aside>

      <main className="flex-1 flex flex-col items-center lg:justify-center px-7 pt-11 pb-9 sm:p-10 lg:p-16 relative overflow-hidden bg-white">
        <div
          className="lg:hidden absolute -right-12 -top-14 size-[220px] pointer-events-none rounded-full bg-brand-tint/75"
          aria-hidden="true"
        />
        <div
          className="lg:hidden absolute -right-16 top-10 size-[140px] pointer-events-none rounded-full bg-brand-soft/60"
          aria-hidden="true"
        />

        <div className="lg:hidden w-full max-w-[400px] mb-5 flex justify-start relative z-10">
          <Link
            href="/"
            className="font-display font-extrabold text-[20px] tracking-tight text-ink-strong"
          >
            <span>Homee</span>
            <span className="text-brand-dark">&apos;z</span>
          </Link>
        </div>

        <div className="w-full max-w-[400px] relative z-10">{children}</div>
      </main>
    </div>
  );
}
