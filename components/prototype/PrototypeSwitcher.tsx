'use client';

// PROTOTYPE — jetable. Barre flottante pour passer d'une variante à l'autre (?variant=).
// Cachée en production ; visible en dev et sur les aperçus Vercel de la branche prototype.

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export const SHOW_PROTOTYPE = process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_VERCEL_ENV === 'preview';

export function useVariant<K extends string>(keys: readonly K[]): K {
  const v = useSearchParams().get('variant');
  return SHOW_PROTOTYPE && v && (keys as readonly string[]).includes(v) ? (v as K) : keys[0];
}

export function PrototypeSwitcher({ variants, labels }: { variants: readonly string[]; labels: Record<string, string> }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const current = useVariant(variants);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const go = (dir: 1 | -1) => {
    const i = (variants.indexOf(current) + dir + variants.length) % variants.length;
    const next = new URLSearchParams(params.toString());
    next.set('variant', variants[i]);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  useEffect(() => {
    if (!SHOW_PROTOTYPE) return;
    document.documentElement.style.setProperty('--proto-bar', '64px');
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest('input, textarea, select, [contenteditable]') || t.isContentEditable)) return;
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.documentElement.style.removeProperty('--proto-bar');
    };
  });

  if (!SHOW_PROTOTYPE || !mounted) return null;
  // Rendu dans <body> : hors de la page animée, la barre reste vraiment fixe.
  return createPortal(
    <div className="proto-bar" role="toolbar" aria-label="Variantes du prototype">
      <button type="button" onClick={() => go(-1)} aria-label="Variante précédente">
        ←
      </button>
      <span>
        <b>{current}</b> {labels[current]}
      </span>
      <button type="button" onClick={() => go(1)} aria-label="Variante suivante">
        →
      </button>
    </div>,
    document.body,
  );
}
