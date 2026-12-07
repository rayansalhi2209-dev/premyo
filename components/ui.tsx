'use client';

import { useEffect, type ReactNode } from 'react';

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'logo logo--compact' : 'logo'} aria-label="PREMYO — prévention, récupération, mobilité">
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
}: {
  options: readonly { id: T; label: string }[];
  value: T[];
  onChange: (next: T[]) => void;
  multiple?: boolean;
  name: string;
  describedBy?: string;
  columns?: number;
}) {
  return (
    <div
      className="chips"
      role={multiple ? 'group' : 'radiogroup'}
      aria-label={name}
      aria-describedby={describedBy}
      style={columns ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined}
    >
      {options.map((o) => {
        const selected = value.includes(o.id);
        return (
          <button
            key={String(o.id)}
            type="button"
            className={selected ? 'chip chip--on' : 'chip'}
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={selected}
            onClick={() => {
              if (multiple) onChange(selected ? value.filter((v) => v !== o.id) : [...value, o.id]);
              else onChange([o.id]);
            }}
          >
            {multiple && <span className="chip__box" aria-hidden="true" />}
            {o.label}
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
      <CheckIcon /> {message}
    </div>
  );
}

export function StepIndicator({ step, total }: { step: number; total: number }) {
  return (
    <div className="steps" aria-label={`Étape ${step} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < step ? 'steps__bar steps__bar--on' : 'steps__bar'} />
      ))}
      <span className="steps__label">
        Étape {step}/{total}
      </span>
    </div>
  );
}

export function CheckIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Icon({ name }: { name: 'menu' | 'close' | 'home' | 'user' | 'calendar' | 'bag' | 'gear' | 'chevL' | 'chevR' | 'chevD' | 'play' | 'clock' | 'link' }) {
  const p = {
    width: 22,
    height: 22,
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
      return <svg {...p}><path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" /></svg>;
    case 'user':
      return <svg {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>;
    case 'calendar':
      return <svg {...p}><rect x="3.5" y="5" width="17" height="15" rx="2" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>;
    case 'bag':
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
      return <svg {...p} fill="currentColor" stroke="none"><path d="M8 5.5v13a1 1 0 0 0 1.5.9l10.4-6.5a1 1 0 0 0 0-1.8L9.5 4.6A1 1 0 0 0 8 5.5z" /></svg>;
    case 'clock':
      return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
    case 'link':
      return <svg {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg>;
  }
}
