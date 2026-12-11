import { useState } from 'react';
import type { ReactNode } from 'react';

export const inputClass =
  'w-full rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-ink';

export const primaryButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-medium text-paper transition hover:bg-moss disabled:cursor-not-allowed disabled:opacity-50';

export const acidButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-full bg-acid px-4 py-2 text-sm font-medium text-ink transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50';

export const lineButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-medium text-ink transition hover:border-ink disabled:cursor-not-allowed disabled:opacity-50';

export const dangerButtonClass =
  'inline-flex items-center justify-center gap-2 rounded-full bg-clay px-4 py-2 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50';

export function LoopMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="14" fill="#17191c" />
      <path
        d="M15 29c1-8 7-12 12-9 4 2 5 8 2 12"
        fill="none"
        stroke="#e2f56a"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M33 19c-1 8-7 12-12 9-4-2-5-8-2-12"
        fill="none"
        stroke="#f6f1e7"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-medium">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-xl border border-clay/30 bg-white px-3 py-2 text-sm text-clay">
      {message}
    </p>
  );
}

export function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-white/70 px-5 py-8">
      <p className="font-display text-2xl">{title}</p>
      <p className="mt-2 max-w-md text-sm text-muted">{body}</p>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  body,
  action,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.16em] text-muted">{eyebrow}</p>
        ) : null}
        <h1 className="font-display text-4xl leading-none tracking-tight">{title}</h1>
        {body ? <p className="mt-3 max-w-xl text-sm text-muted">{body}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function StatusPill({ value }: { value: string }) {
  const tone =
    value === 'accepted' || value === 'completed' || value === 'checked_in'
      ? 'bg-moss text-paper'
      : value === 'flagged' || value === 'rejected' || value === 'no_show' || value === 'cancelled'
        ? 'bg-clay text-white'
        : value === 'open' || value === 'waiting' || value === 'in_progress'
          ? 'bg-acid text-ink'
          : 'bg-white text-ink';
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-medium uppercase tracking-wide ${tone}`}>
      {value.replaceAll('_', ' ')}
    </span>
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button type="button" className={lineButtonClass} onClick={() => void copy()}>
      {copied ? 'Copied' : label}
    </button>
  );
}

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl border border-line bg-white/80 p-5 ${className}`}>{children}</section>;
}
