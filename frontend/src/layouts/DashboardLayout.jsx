import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Users, FileText, BarChart3, ClipboardList, History, Trophy, LogOut, Menu, X, ListChecks } from 'lucide-react';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';

const NAV = {
  admin: [
    { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/admin/users', label: 'User management', icon: Users },
    { to: '/admin/exams', label: 'Exams & questions', icon: FileText },
    { to: '/admin/results', label: 'All results', icon: BarChart3 },
  ],
  teacher: [
    { to: '/teacher/dashboard', label: 'Overview', icon: LayoutDashboard },
    { to: '/teacher/exams', label: 'My exams', icon: FileText },
    { to: '/teacher/submissions', label: 'Submissions', icon: ClipboardList },
  ],
  student: [
    { to: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/student/exams', label: 'Exams', icon: ListChecks },
    { to: '/student/results', label: 'Results', icon: Trophy },
    { to: '/student/history', label: 'History', icon: History },
  ],
};
const roleLabel = { admin: 'Administrator', teacher: 'Teacher', student: 'Student' };

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = NAV[user.role];

  const signOut = () => { navigate('/', { replace: true }); logout(); };

  const sidebar = (
    <div className="flex h-full flex-col bg-navy-900/95 p-4">
      <div className="flex items-center justify-between px-2 py-2"><Logo to={items[0].to} /><button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button></div>
      <nav className="mt-8 flex-1 space-y-1" aria-label="Dashboard">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-gradient-to-r from-brand-500/25 to-violet-500/20 text-white ring-1 ring-white/10' : 'text-slate-400 hover:bg-white/5 hover:text-white'}`}>
            <Icon className="h-5 w-5" />{label}
          </NavLink>
        ))}
      </nav>
      <button onClick={signOut} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"><LogOut className="h-5 w-5" />Logout</button>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-white/10 lg:block">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-40 lg:hidden"><div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-72 border-r border-white/10">{sidebar}</aside></div>}
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-white/10 bg-navy-950/80 px-4 backdrop-blur-xl sm:px-8">
        <button className="rounded-lg p-2 hover:bg-white/10 lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
        <p className="hidden text-sm text-slate-400 lg:block">{roleLabel[user.role]} workspace</p>
        <div className="flex items-center gap-3">
          <div className="text-right"><p className="text-sm font-semibold text-white">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p></div>
          <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 font-bold text-white">{user.name.slice(0, 1).toUpperCase()}</div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl p-4 sm:p-8"><Outlet /></main>
    </div>
  );
}
