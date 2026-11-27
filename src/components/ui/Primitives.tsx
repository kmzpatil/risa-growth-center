import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import type { Recommendation } from '../../engine/types';

export const Card: React.FC<{
  title?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}> = ({ title, action, className = '', children }) => (
  <section className={`rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4 ${className}`}>
    {(title || action) && (
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        {title && <h3 className="text-sm font-semibold text-slate-800">{title}</h3>}
        {action}
      </div>
    )}
    {children}
  </section>
);

export const KpiCard: React.FC<{
  label: string;
  value: string;
  sub?: string;
  fraction?: number | null;
}> = ({ label, value, sub, fraction }) => {
  const pctWidth = fraction != null ? Math.min(100, Math.max(0, fraction * 100)) : null;
  const barColor =
    fraction == null
      ? ''
      : fraction >= 1
        ? 'bg-emerald-600'
        : fraction >= 0.85
          ? 'bg-blue-600'
          : 'bg-amber-500';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 sm:p-4">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs leading-relaxed text-slate-500">{sub}</div>}
      {pctWidth != null && (
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pctWidth}%` }} />
        </div>
      )}
    </div>
  );
};

export const Tag: React.FC<{
  tone: Recommendation | 'NO DATA' | 'CHANGE' | 'STOP' | string;
  title?: string;
  className?: string;
  children?: React.ReactNode;
}> = ({ tone, title, className = '', children }) => {
  const styles: Record<string, string> = {
    SCALE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
    FIX: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    CHANGE: 'bg-amber-50 text-amber-700 ring-amber-600/20',
    CUT: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    STOP: 'bg-rose-50 text-rose-700 ring-rose-600/20',
    STOPPED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    PAUSED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
    'NO DATA': 'bg-slate-100 text-slate-600 ring-slate-500/20',
  };
  return (
    <span
      title={title}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
        styles[tone] || styles.STOPPED
      } ${className}`}
    >
      {children || tone}
    </span>
  );
};

export const Callout: React.FC<{
  variant?: 'info' | 'good' | 'bad';
  children: React.ReactNode;
  className?: string;
}> = ({ variant = 'info', children, className = '' }) => {
  const styles = {
    info: 'border-blue-200 bg-blue-50/70 text-slate-800',
    good: 'border-emerald-200 bg-emerald-50/70 text-slate-800',
    bad: 'border-rose-200 bg-rose-50/70 text-slate-800',
  };
  return (
    <div className={`rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed ${styles[variant]} ${className}`}>
      {children}
    </div>
  );
};

export const ModalSheet: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ open, onClose, title, children }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[1px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-4 sm:p-5 shadow-xl pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
          <h3 className="text-base font-semibold text-slate-900">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
