import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { dashboardPath } from '../utils/format';

const links = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Features', to: { pathname: '/', hash: '#features' } },
  { label: 'How It Works', to: { pathname: '/', hash: '#how-it-works' } },
  { label: 'Contact', to: '/contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user } = useAuth();
  const { pathname, hash } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname, hash]);

  const isActive = (to) => {
    if (typeof to === 'string') return pathname === to && !hash;
    return pathname === '/' && hash === to.hash;
  };
  const cls = (to) => `rounded-lg px-3 py-2 text-sm font-medium transition hover:text-white ${isActive(to) ? 'text-white' : 'text-slate-400'}`;

  return (
    <header className={`fixed inset-x-0 top-0 z-40 transition ${scrolled || open ? 'border-b border-white/10 bg-navy-950/80 backdrop-blur-xl' : 'border-b border-transparent'}`}>
      <nav className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6" aria-label="Main">
        <Logo />
        <div className="hidden items-center gap-1 lg:flex">
          {links.map((l) => <Link key={l.label} to={l.to} className={cls(l.to)}>{l.label}</Link>)}
        </div>
        <div className="hidden items-center gap-3 lg:flex">
          {user ? (
            <Link to={dashboardPath(user.role)} className="btn-primary">Go to dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Login</Link>
              <Link to="/register" className="btn-primary">Get Started</Link>
            </>
          )}
        </div>
        <button className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle menu" aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      {open && (
        <div className="space-y-1 border-t border-white/10 px-4 pb-5 pt-3 lg:hidden">
          {links.map((l) => <Link key={l.label} to={l.to} className={`block ${cls(l.to)}`}>{l.label}</Link>)}
          <div className="grid grid-cols-2 gap-3 pt-3">
            {user ? <Link to={dashboardPath(user.role)} className="btn-primary col-span-2">Go to dashboard</Link> : (
              <>
                <Link to="/login" className="btn-ghost">Login</Link>
                <Link to="/register" className="btn-primary">Get Started</Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
