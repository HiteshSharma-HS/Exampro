import { useEffect } from 'react';
import { Loader2, Inbox, AlertTriangle, X } from 'lucide-react';

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={`animate-spin ${className}`} aria-hidden />;

export const PageLoader = () => (
  <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading">
    <Spinner className="h-8 w-8 text-brand-400" />
  </div>
);

export const EmptyState = ({ icon: Icon = Inbox, title, text, action }) => (
  <div className="flex flex-col items-center px-6 py-14 text-center">
    <div className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white/5 text-slate-400"><Icon className="h-7 w-7" /></div>
    <h3 className="text-base font-semibold">{title}</h3>
    {text && <p className="mt-1 max-w-sm text-sm text-slate-400">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="flex flex-col items-center px-6 py-12 text-center">
    <AlertTriangle className="mb-3 h-8 w-8 text-rose-400" />
    <p className="text-sm text-rose-300">{message}</p>
    {onRetry && <button onClick={onRetry} className="btn-ghost btn-sm mt-4">Try again</button>}
  </div>
);

/** Renders loading / error / empty / content states in one place. */
export function DataState({ loading, error, empty, emptyProps, onRetry, children }) {
  if (loading) return <div className="grid place-items-center py-16"><Spinner className="h-7 w-7 text-brand-400" /></div>;
  if (error) return <ErrorState message={error} onRetry={onRetry} />;
  if (empty) return <EmptyState {...emptyProps} />;
  return children;
}

const tones = {
  blue: 'from-blue-500/20 to-blue-500/5 text-blue-300',
  violet: 'from-violet-500/20 to-violet-500/5 text-violet-300',
  emerald: 'from-emerald-500/20 to-emerald-500/5 text-emerald-300',
  amber: 'from-amber-500/20 to-amber-500/5 text-amber-300',
  rose: 'from-rose-500/20 to-rose-500/5 text-rose-300',
};
export const StatCard = ({ icon: Icon, label, value, hint, tone = 'blue' }) => (
  <div className="glass flex items-center gap-4 p-5">
    <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${tones[tone]}`}><Icon className="h-6 w-6" /></div>
    <div className="min-w-0">
      <p className="text-sm text-slate-400">{label}</p>
      <p className="font-display text-2xl font-bold text-white">{value}</p>
      {hint && <p className="truncate text-xs text-slate-500">{hint}</p>}
    </div>
  </div>
);

export const Badge = ({ tone, children }) => <span className={`badge ${tone || 'bg-white/10 text-slate-300'}`}>{children}</span>;

export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`glass my-8 w-full ${wide ? 'max-w-2xl' : 'max-w-md'} bg-navy-900/95 p-6`}>
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export const ConfirmModal = ({ open, onClose, onConfirm, title, text, confirmLabel = 'Confirm', busy }) => (
  <Modal open={open} onClose={onClose} title={title}>
    <p className="text-sm text-slate-300">{text}</p>
    <div className="mt-6 flex justify-end gap-3">
      <button className="btn-ghost" onClick={onClose}>Cancel</button>
      <button className="btn-danger" onClick={onConfirm} disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{confirmLabel}</button>
    </div>
  </Modal>
);

export const Field = ({ label, error, children, hint }) => (
  <div>
    {label && <label className="label">{label}</label>}
    {children}
    {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    {error && <p className="mt-1 text-xs text-rose-400" role="alert">{error}</p>}
  </div>
);

export const PageHeader = ({ title, subtitle, action }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
    </div>
    {action}
  </div>
);
