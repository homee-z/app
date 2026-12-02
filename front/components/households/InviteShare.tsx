'use client';

import { useState } from 'react';

const btnOutline =
  'flex-1 rounded-[12px] border border-[#e6e2da] bg-white px-[18px] py-[11px] text-[13px] font-bold text-[#25291f] transition-colors hover:bg-[#faf9f6] disabled:opacity-50 lg:text-[13.5px]';

type Copied = 'code' | 'message' | null;

export function InviteShare({ code, householdName }: { code: string; householdName: string }) {
  const [copied, setCopied] = useState<Copied>(null);
  const [canShare] = useState(
    () => typeof navigator !== 'undefined' && typeof navigator.share === 'function',
  );
  const [error, setError] = useState<string | null>(null);

  const message = () =>
    `Rejoins mon foyer « ${householdName} » sur Homee'z : ${window.location.origin}/foyer?code=${code}`;

  async function copy(kind: Exclude<Copied, null>) {
    setError(null);
    try {
      await navigator.clipboard.writeText(kind === 'code' ? code : message());
      setCopied(kind);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      setError('Impossible de copier. Copiez le code manuellement.');
    }
  }

  async function share() {
    setError(null);
    try {
      await navigator.share({ title: `Rejoindre ${householdName}`, text: message() });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        setError('Le partage a échoué. Copiez le message à la place.');
      }
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <span className="rounded-[12px] border border-dashed border-[#d8d3c8] bg-[#faf9f6] px-4 py-3.5 text-center font-display text-[18px] font-extrabold tracking-[0.06em] text-[#c1622a]">
        {code || '—'}
      </span>
      <p className="-mb-1 text-[12px] font-semibold text-[#8a8577]">Copier :</p>
      <div className="flex gap-2.5">
        <button type="button" onClick={() => copy('code')} disabled={!code} className={btnOutline}>
          {copied === 'code' ? 'Copié ✓' : 'Le code'}
        </button>
        <button type="button" onClick={() => copy('message')} disabled={!code} className={btnOutline}>
          {copied === 'message' ? 'Copié ✓' : 'Le message'}
        </button>
      </div>
      {canShare && (
        <button type="button" onClick={share} disabled={!code} className={btnOutline}>
          Partager…
        </button>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-[#b23a3a]">
          {error}
        </p>
      )}
    </div>
  );
}
