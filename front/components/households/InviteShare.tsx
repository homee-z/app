'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/Button';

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
      <span className="rounded-[12px] border border-dashed border-line-strong bg-surface px-4 py-3.5 text-center font-display text-[18px] font-extrabold tracking-[0.06em] text-brand">
        {code || '—'}
      </span>
      <p className="-mb-1 text-[12px] font-semibold text-ink-faint">Copier :</p>
      <div className="flex gap-2.5">
        <Button variant="outline" size="sm" onClick={() => copy('code')} disabled={!code} className="flex-1">
          {copied === 'code' ? 'Copié ✓' : 'Le code'}
        </Button>
        <Button variant="outline" size="sm" onClick={() => copy('message')} disabled={!code} className="flex-1">
          {copied === 'message' ? 'Copié ✓' : 'Le message'}
        </Button>
      </div>
      {canShare && (
        <Button variant="outline" size="sm" onClick={share} disabled={!code} className="flex-1">
          Partager…
        </Button>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
