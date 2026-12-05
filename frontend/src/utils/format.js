export const dashboardPath = (role) => ({ admin: '/admin/dashboard', teacher: '/teacher/dashboard', student: '/student/dashboard' }[role] || '/login');
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
export const fmtDateTime = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '-');
export const fmtDuration = (m) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m} min`);
export const fmtSeconds = (s) => `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`;
export const clock = (ms) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60;
  return `${h ? `${h}:` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
};
export const toLocalInput = (d) => {
  if (!d) return '';
  const x = new Date(d);
  x.setMinutes(x.getMinutes() - x.getTimezoneOffset());
  return x.toISOString().slice(0, 16);
};
export const statusTone = { upcoming: 'bg-amber-500/15 text-amber-300', live: 'bg-emerald-500/15 text-emerald-300', ended: 'bg-slate-500/20 text-slate-300', draft: 'bg-slate-500/20 text-slate-300', published: 'bg-emerald-500/15 text-emerald-300', submitted: 'bg-emerald-500/15 text-emerald-300', in_progress: 'bg-blue-500/15 text-blue-300', not_started: 'bg-amber-500/15 text-amber-300', missed: 'bg-rose-500/15 text-rose-300' };
export const exportCsv = (filename, rows) => {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob([rows.map((r) => r.map(esc).join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
};
