'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { LOGO_BOWL, LOGO_INK, LOGO_STEM } from '@/lib/logo';

/** Symbole PREMYO : « P » italique jaune fluo sur carré noir (tracé dans lib/logo.ts). */
export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 1254 1254" aria-hidden="true">
      <rect width="1254" height="1254" rx="280" fill="#000" />
      <rect x="6" y="6" width="1242" height="1242" rx="274" fill="none" stroke="#fff" strokeOpacity="0.14" strokeWidth="12" />
      <path d={LOGO_BOWL} fill={LOGO_INK} />
      <path d={LOGO_STEM} fill={LOGO_INK} />
    </svg>
  );
}

export function Logo({ compact = false, withMark = false }: { compact?: boolean; withMark?: boolean }) {
  return (
    <div className={compact ? 'logo logo--compact' : 'logo'} role="img" aria-label="PREMYO — prévention, récupération, mobilité">
      {withMark && <LogoMark size={56} className="logo__mark" />}
      <div className="logo__word" aria-hidden="true">
        PREM<span>Y</span>O
      </div>
      {!compact && (
        <div className="logo__tagline" aria-hidden="true">
          prévention <i>·</i> récupération <i>·</i> mobilité
        </div>
      )}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  const errId = htmlFor ? `${htmlFor}-error` : undefined;
  return (
    <div className={error ? 'field field--error' : 'field'}>
      {htmlFor ? (
        <label className="field__label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : (
        <span className="field__label">{label}</span>
      )}
      {children}
      {hint && !error && <p className="field__hint">{hint}</p>}
      {error && (
        <p className="field__error" id={errId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export function ChipGroup<T extends string | number>({
  options,
  value,
  onChange,
  multiple = false,
  name,
  describedBy,
  columns,
  variant = 'default',
}: {
  /** `soon` : option visible mais pas encore disponible (grisée, mention « Bientôt »). */
  options: readonly { id: T; label: string; short?: string; soon?: boolean }[];
  value: T[];
  onChange: (next: T[]) => void;
  multiple?: boolean;
  name: string;
  describedBy?: string;
  columns?: number;
  /** « round » : pastilles rondes compactes (jours de la semaine) */
  variant?: 'default' | 'round';
}) {
  return (
    <div
      className={variant === 'round' ? 'chips chips--round' : 'chips'}
      role={multiple ? 'group' : 'radiogroup'}
      aria-label={name}
      aria-describedby={describedBy}
      style={columns && variant !== 'round' ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((o) => {
        const selected = value.includes(o.id);
        return (
          <button
            key={String(o.id)}
            type="button"
            className={o.soon ? 'chip chip--soon' : selected ? 'chip chip--on' : 'chip'}
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={selected && !o.soon}
            disabled={o.soon}
            aria-label={variant === 'round' ? o.label : o.soon ? `${o.label}, bientôt disponible` : undefined}
            onClick={() => {
              if (multiple) onChange(selected ? value.filter((v) => v !== o.id) : [...value, o.id]);
              else onChange([o.id]);
            }}
          >
            {variant === 'round' ? <span aria-hidden="true">{o.short ?? o.label}</span> : o.label}
            {o.soon && (
              <span className="chip__soon" aria-hidden="true">
                Bientôt
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function Toast({ message, onDone }: { message: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2400);
    return () => clearTimeout(t);
  }, [message, onDone]);
  return (
    <div className="toast" role="status" aria-live="polite">
      <Icon name="check" size={18} /> {message}
    </div>
  );
}

export function StepIndicator({ step, total }: { step: number; total: number }) {
  return (
    <div className="steps" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label={`Étape ${step} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < step ? 'steps__bar steps__bar--on' : 'steps__bar'} />
      ))}
      <span className="steps__label" aria-hidden="true">
        Étape {step}/{total}
      </span>
    </div>
  );
}

export type IconName =
  | 'menu' | 'close' | 'home' | 'user' | 'calendar' | 'bag' | 'gear' | 'chevL' | 'chevR' | 'chevD'
  | 'play' | 'pause' | 'clock' | 'link' | 'check' | 'alert' | 'flame' | 'ball' | 'shield' | 'wave'
  | 'stretch' | 'moon' | 'skip' | 'skipBack' | 'flag' | 'bolt' | 'target' | 'playSquare' | 'team' | 'dumbbell' | 'boot' | 'trophy';

/** `filled` : version pleine pour home, calendar, bag (onglet actif) et flame (série). */
export function Icon({ name, size = 22, filled = false }: { name: IconName; size?: number; filled?: boolean }) {
  const p = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };
  switch (name) {
    case 'menu':
      return <svg {...p}><path d="M4 7h16M4 12h16M4 17h10" /></svg>;
    case 'close':
      return <svg {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>;
    case 'home':
      if (filled) return <svg {...p}><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" fill="currentColor" /></svg>;
      return <svg {...p}><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /></svg>;
    case 'user':
      return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
    case 'team':
      if (filled) return <svg {...p}><circle cx="9" cy="8" r="3.5" fill="currentColor" /><path d="M2.5 20c1-3.6 3.5-5.5 6.5-5.5s5.5 1.9 6.5 5.5z" fill="currentColor" /><path d="M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.7.8 2.9 2.5 3.5 5.2" /></svg>;
      return <svg {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c1-3.6 3.5-5.5 6.5-5.5s5.5 1.9 6.5 5.5M15.5 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.7.8 2.9 2.5 3.5 5.2" /></svg>;
    case 'dumbbell':
      if (filled) return <svg {...p}><rect x="2.5" y="9" width="3" height="6" rx="1" fill="currentColor" /><rect x="5.5" y="6.5" width="3.5" height="11" rx="1.2" fill="currentColor" /><rect x="15" y="6.5" width="3.5" height="11" rx="1.2" fill="currentColor" /><rect x="18.5" y="9" width="3" height="6" rx="1" fill="currentColor" /><path d="M9 12h6" /></svg>;
      return <svg {...p}><rect x="2.5" y="9" width="3" height="6" rx="1" /><rect x="5.5" y="6.5" width="3.5" height="11" rx="1.2" /><rect x="15" y="6.5" width="3.5" height="11" rx="1.2" /><rect x="18.5" y="9" width="3" height="6" rx="1" /><path d="M9 12h6" /></svg>;
    case 'boot':
      // crampon de foot de profil, au trait comme le trophée : bout à gauche, lacets, talon relevé, semelle avec une marche, crampons avant et arrière
      return <svg {...p}><path d="M2.5 15c0-1.8 1.1-2.9 2.9-3.4l7.1-4.8c1 1.6 2.4 2.4 3.9 2.4 1.6 0 2.8-.9 3.4-2.6l1.2-.4.6 10.3H4c-.8 0-1.5-.7-1.5-1.5z" /><path d="M3 14.6h8.8l1.4-1.3h8.2" /><path d="M7.6 10.1l1 1.7M9.6 8.8l1 1.7M11.4 7.6l1 1.7" /><path d="M5.2 16.5v2.2M8.4 16.5v2.2M11.6 16.5v2.2M16.2 16.5v2.2M19.6 16.5v2.2" /></svg>;
    case 'trophy':
      return <svg {...p}><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M7 6H4v1.5A3.5 3.5 0 0 0 7.4 11M17 6h3v1.5a3.5 3.5 0 0 1-3.4 3.5" /><path d="M12 14v3M9 20.5h6l-.8-3.5H9.8z" /></svg>;
    case 'calendar':
      if (filled) return <svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" fill="currentColor" /><path d="M8 3v4M16 3v4" /><path d="M3.5 10h17" stroke="var(--surface)" /></svg>;
      return <svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>;
    case 'bag':
      if (filled) return <svg {...p}><path d="M5 8h14l-1 12H6z" fill="currentColor" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>;
      return <svg {...p}><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></svg>;
    case 'gear':
      return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
    case 'chevL':
      return <svg {...p}><path d="M15 6l-6 6 6 6" /></svg>;
    case 'chevR':
      return <svg {...p}><path d="M9 6l6 6-6 6" /></svg>;
    case 'chevD':
      return <svg {...p}><path d="M6 9l6 6 6-6" /></svg>;
    case 'play':
      return <svg {...p} fill="currentColor" stroke="none"><path d="M7 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L8.5 4.6A1 1 0 0 0 7 5.5z" /></svg>;
    case 'pause':
      return <svg {...p} fill="currentColor" stroke="none"><rect x="6" y="5" width="4.5" height="14" rx="1.2" /><rect x="13.5" y="5" width="4.5" height="14" rx="1.2" /></svg>;
    case 'playSquare':
      return <svg {...p}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><path d="M10 8.6v6.8a.6.6 0 0 0 .9.5l5.4-3.4a.6.6 0 0 0 0-1l-5.4-3.4a.6.6 0 0 0-.9.5z" fill="currentColor" strokeWidth={1.4} /></svg>;
    case 'skip':
      return <svg {...p}><path d="M6 5l9 7-9 7z" fill="currentColor" stroke="none" /><path d="M18 5v14" /></svg>;
    case 'skipBack':
      return <svg {...p}><path d="M18 5l-9 7 9 7z" fill="currentColor" stroke="none" /><path d="M6 5v14" /></svg>;
    case 'flag':
      return <svg {...p}><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" fill="currentColor" fillOpacity=".25" /></svg>;
    case 'clock':
      return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
    case 'link':
      return <svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>;
    case 'check':
      return <svg {...p} strokeWidth={2.6}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
    case 'alert':
      return <svg {...p}><path d="M12 8v5M12 16.5v.01" /><path d="M10.3 3.9L2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></svg>;
    case 'flame':
      if (filled) return <svg {...p}><path d="M12 21c4 0 7-2.7 7-6.6 0-3.2-2-5.6-3.6-7.3-.4 1.8-1.4 3-2.7 3.4C13 7 11.6 4.6 9.5 3c.3 2.7-1.2 4.6-2.7 6.3C5.6 10.7 5 12.3 5 14.4 5 18.3 8 21 12 21z" fill="currentColor" /></svg>;
      return <svg {...p}><path d="M12 21c4 0 7-2.7 7-6.6 0-3.2-2-5.6-3.6-7.3-.4 1.8-1.4 3-2.7 3.4C13 7 11.6 4.6 9.5 3c.3 2.7-1.2 4.6-2.7 6.3C5.6 10.7 5 12.3 5 14.4 5 18.3 8 21 12 21z" /></svg>;
    case 'ball':
      return <svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7.5l3.6 2.6-1.4 4.2H9.8l-1.4-4.2z" /><path d="M12 3v4.5M15.6 10.1l4.6-1.4M14.2 14.3l2.8 3.9M9.8 14.3L7 18.2M8.4 10.1L3.8 8.7" /></svg>;
    case 'shield':
      return <svg {...p}><path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z" /><path d="M8.8 12l2.2 2.2 4.2-4.4" /></svg>;
    case 'wave':
      return <svg {...p}><path d="M3 12c2.5-4 4.5-4 7 0s4.5 4 7 0 3-3 4-2" /><path d="M3 17c2.5-3 4.5-3 7 0s4.5 3 7 0" opacity=".5" /></svg>;
    case 'stretch':
      return <svg {...p}><circle cx="14" cy="4.5" r="2" /><path d="M7 21l3-6 3 2v4M13 17l1-6-4-2-3 3M14 11l4 2 2-3" /></svg>;
    case 'moon':
      return <svg {...p}><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" /></svg>;
    case 'bolt':
      return <svg {...p}><path d="M13 2.5L4.5 13.5H12l-1 8 8.5-11H12z" /></svg>;
    case 'target':
      return <svg {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" /></svg>;
  }
}

/** Icône associée au type de séance (jamais la couleur seule). */
export function tagIcon(tag: string): IconName {
  if (tag === 'Récupération') return 'wave';
  if (tag === 'Mobilité') return 'stretch';
  return 'shield';
}

/** Fenêtre de confirmation (quitter une séance, effacer des données). Échap ou le fond = Annuler. */
export function ConfirmDialog({
  open,
  title,
  text,
  confirmLabel,
  cancelLabel = 'Annuler',
  danger = false,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  text: string;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);
  if (!open) return null;
  return (
    <div className="dialog" onClick={(e) => e.target === e.currentTarget && onCancel()}>
      <div className="dialog__box" role="alertdialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-text">
        <h2 className="dialog__title" id="dialog-title">{title}</h2>
        <p className="dialog__text" id="dialog-text">{text}</p>
        <div className="dialog__row">
          <button type="button" ref={cancelRef} className="btn btn--primary btn--block" onClick={onCancel}>
            {cancelLabel}
          </button>
          <button type="button" className={danger ? 'btn btn--danger-ghost btn--block' : 'btn btn--ghost btn--block'} onClick={onConfirm}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
