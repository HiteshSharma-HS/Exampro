import { useState } from 'react';
import toast from 'react-hot-toast';
import { Users, GraduationCap, FileText, ClipboardCheck, Plus, Search, Trash2, Ban, CheckCircle2, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import { get, post, put, del, errMsg } from '../services/api';
import { Badge, ConfirmModal, DataState, Field, Modal, PageHeader, Spinner, StatCard } from '../components/ui';
import { ChartCard, Bars, Lines, Donut } from '../components/charts';
import { fmtDate } from '../utils/format';

export function AdminDashboard() {
  const { data, loading, error, reload } = useFetch(() => get('/admin/analytics'), []);
  const t = data?.totals;
  return (
    <>
      <PageHeader title="Admin overview" subtitle="Platform activity and performance" />
      <DataState loading={loading} error={error} onRetry={reload}>
        {data && (<>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={Users} label="Total students" value={t.students} tone="blue" />
            <StatCard icon={GraduationCap} label="Total teachers" value={t.teachers} tone="violet" />
            <StatCard icon={FileText} label="Total examinations" value={t.exams} hint={`${t.publishedExams} published`} tone="emerald" />
            <StatCard icon={ClipboardCheck} label="Total results" value={t.results} hint={`Average score ${data.averageScore}%`} tone="amber" />
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-2">
            <ChartCard title="Monthly examination activity" subtitle="Last 6 months" empty={!data.monthly.some((m) => m.attempts || m.exams)}><Bars data={data.monthly} x="month" keys={[{ key: 'attempts', name: 'Attempts' }, { key: 'exams', name: 'Exams created' }]} /></ChartCard>
            <ChartCard title="Student performance" subtitle="Number of results by score range (%)" empty={!t.results}><Bars data={data.distribution} x="range" keys={[{ key: 'count', name: 'Students' }]} colors={['#8b5cf6']} /></ChartCard>
            <ChartCard title="Exam participation" subtitle="Most attempted exams" empty={!data.participation.length}><Bars data={data.participation} x="name" keys={[{ key: 'attempts', name: 'Attempts' }]} colors={['#3b82f6']} /></ChartCard>
            <ChartCard title="Pass / fail statistics" empty={!t.results}><Donut data={data.passFail} /></ChartCard>
          </div>
        </>)}
      </DataState>
    </>
  );
}

const blank = { name: '', email: '', password: '', role: 'teacher' };
const roleTone = { admin: 'bg-rose-500/15 text-rose-300', teacher: 'bg-violet-500/15 text-violet-300', student: 'bg-blue-500/15 text-blue-300' };

export function AdminUsers() {
  const { user: me } = useAuth();
  const [q, setQ] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useFetch(() => get('/admin/users', { q, role, page, limit: 15 }), [q, role, page]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [reset, setReset] = useState(null);
  const [newPw, setNewPw] = useState('');
  const users = data?.users || [];

  const create = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Enter a name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email';
    if (form.password.length < 8) er.password = 'At least 8 characters';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { await post('/admin/users', form); toast.success(`${form.role} account created`); setOpen(false); setForm(blank); reload(); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const act = async (fn, msg) => { try { await fn(); toast.success(msg); reload(); } catch (err) { toast.error(errMsg(err)); } };
  const remove = async () => { setBusy(true); await act(() => del(`/admin/users/${toDelete.id}`), 'User deleted'); setBusy(false); setToDelete(null); };
  const doReset = async (e) => {
    e.preventDefault();
    if (newPw.length < 8) return toast.error('Password must be at least 8 characters');
    setBusy(true); await act(() => put(`/admin/users/${reset.id}`, { password: newPw }), 'Password updated'); setBusy(false); setReset(null); setNewPw('');
  };

  return (
    <>
      <PageHeader title="User management" subtitle="Students, teachers and administrators" action={<button className="btn-primary" onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add user</button>} />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" /><input className="input pl-9" placeholder="Search name, email or roll number" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} aria-label="Search users" /></div>
        <select className="input w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by role"><option value="">All roles</option><option value="student">Students</option><option value="teacher">Teachers</option><option value="admin">Admins</option></select>
      </div>
      <div className="glass overflow-x-auto">
        <DataState loading={loading} error={error} onRetry={reload} empty={!users.length} emptyProps={{ icon: Users, title: 'No users found', text: 'Try a different search or filter.' }}>
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-white/10"><tr>{['Name', 'Role', 'Joined', 'Status', 'Actions'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-white/[0.03]">
                  <td className="td"><p className="font-medium text-white">{u.name}</p><p className="text-xs text-slate-500">{u.email}{u.rollNumber ? ` · ${u.rollNumber}` : ''}</p></td>
                  <td className="td"><Badge tone={roleTone[u.role]}>{u.role}</Badge></td>
                  <td className="td text-slate-400">{fmtDate(u.createdAt)}</td>
                  <td className="td"><Badge tone={u.isActive ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}>{u.isActive ? 'Active' : 'Disabled'}</Badge></td>
                  <td className="td">
                    {u.id !== me.id ? (
                      <div className="flex gap-1.5">
                        <button className="btn-ghost btn-sm" onClick={() => act(() => put(`/admin/users/${u.id}`, { isActive: !u.isActive }), u.isActive ? 'Account disabled' : 'Account enabled')} aria-label={u.isActive ? 'Disable account' : 'Enable account'}>{u.isActive ? <Ban className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}</button>
                        <button className="btn-ghost btn-sm" onClick={() => setReset(u)} aria-label="Reset password"><KeyRound className="h-4 w-4" /></button>
                        <button className="btn-danger btn-sm" onClick={() => setToDelete(u)} aria-label="Delete user"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    ) : <span className="text-xs text-slate-500">You</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataState>
      </div>
      {data && data.pages > 1 && (
        <div className="mt-4 flex items-center justify-end gap-3 text-sm"><button className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button><span className="text-slate-400">Page {data.page} of {data.pages}</span><button className="btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button></div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add user">
        <form onSubmit={create} noValidate className="space-y-4">
          <Field label="Full name" error={errors.name}><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Email" error={errors.email}><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Temporary password" error={errors.password}><input type="text" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></Field>
          <Field label="Role"><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="teacher">Teacher</option><option value="student">Student</option><option value="admin">Admin</option></select></Field>
          <div className="flex justify-end gap-3 pt-2"><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Create user</button></div>
        </form>
      </Modal>
      <Modal open={!!reset} onClose={() => setReset(null)} title={`Reset password for ${reset?.name}`}>
        <form onSubmit={doReset} className="space-y-4"><Field label="New password"><input type="text" className="input" value={newPw} onChange={(e) => setNewPw(e.target.value)} /></Field><div className="flex justify-end gap-3"><button type="button" className="btn-ghost" onClick={() => setReset(null)}>Cancel</button><button className="btn-primary" disabled={busy}>Update password</button></div></form>
      </Modal>
      <ConfirmModal open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} busy={busy} title="Delete this user?" text={`${toDelete?.name} and all of their attempts and results will be permanently removed.`} confirmLabel="Delete user" />
    </>
  );
}
