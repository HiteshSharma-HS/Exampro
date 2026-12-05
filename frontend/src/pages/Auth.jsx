import { useState } from 'react';
import { Link, useNavigate, useLocation, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Eye, EyeOff, ShieldCheck, Timer, BarChart3 } from 'lucide-react';
import Logo from '../components/Logo';
import { Field, Spinner } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { post, errMsg } from '../services/api';
import { dashboardPath } from '../utils/format';

const emailOk = (v) => /^\S+@\S+\.\S+$/.test(v);
const pwErr = (v) => (v.length < 8 ? 'Use at least 8 characters' : !/[A-Za-z]/.test(v) ? 'Include at least one letter' : !/\d/.test(v) ? 'Include at least one number' : '');

function Shell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden border-r border-white/10 bg-navy-900/50 p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -left-20 top-1/4 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" aria-hidden />
        <div className="pointer-events-none absolute -right-10 bottom-10 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" aria-hidden />
        <Logo />
        <div className="relative">
          <h2 className="max-w-md text-4xl font-extrabold leading-tight">Take exams with confidence.</h2>
          <ul className="mt-8 space-y-5 text-slate-300">
            {[[ShieldCheck, 'Answers are scored securely on the server'], [Timer, 'A timer you cannot tamper with'], [BarChart3, 'Clear analytics after every exam']].map(([I, t]) => <li key={t} className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-white/5 text-brand-300"><I className="h-5 w-5" /></span>{t}</li>)}
          </ul>
        </div>
        <p className="relative text-xs text-slate-500">&copy; {new Date().getFullYear()} ExamPro</p>
      </div>
      <div className="flex items-center justify-center px-4 py-12">
        <div className="w-full max-w-md">
          <Logo className="mb-8 lg:hidden" />
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-sm text-slate-400">{subtitle}</p>
          <div className="mt-8">{children}</div>
          <div className="mt-6 text-center text-sm text-slate-400">{footer}</div>
        </div>
      </div>
    </div>
  );
}

const PasswordInput = ({ value, onChange, placeholder, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input type={show ? 'text' : 'password'} className="input pr-11" value={value} onChange={onChange} placeholder={placeholder} autoComplete={autoComplete} />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white" aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
    </div>
  );
};

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '', remember: true });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!emailOk(form.email)) er.email = 'Enter a valid email address';
    if (!form.password) er.password = 'Enter your password';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const user = await login(form.email.trim(), form.password, form.remember);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      const from = location.state?.from;
      navigate(from && from.startsWith(`/${user.role}`) ? from : dashboardPath(user.role), { replace: true });
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Shell title="Sign in" subtitle="Enter your details to open your dashboard." footer={<>New to ExamPro? <Link className="font-semibold text-brand-400 hover:underline" to="/register">Create an account</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field label="Email" error={errors.email}><input type="email" autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@college.edu" /></Field>
        <Field label="Password" error={errors.password}><PasswordInput autoComplete="current-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password" /></Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-slate-300"><input type="checkbox" className="h-4 w-4 rounded accent-brand-500" checked={form.remember} onChange={(e) => setForm({ ...form, remember: e.target.checked })} />Remember me</label>
          <Link to="/forgot-password" className="text-brand-400 hover:underline">Forgot password?</Link>
        </div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Login</button>
      </form>
    </Shell>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', rollNumber: '', course: '', phone: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 2) er.name = 'Enter your full name';
    if (!emailOk(f.email)) er.email = 'Enter a valid email address';
    if (f.phone && !/^[0-9+\-\s]{7,20}$/.test(f.phone)) er.phone = 'Enter a valid phone number';
    if (pwErr(f.password)) er.password = pwErr(f.password);
    if (f.confirmPassword !== f.password) er.confirmPassword = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const user = await register({ ...f, email: f.email.trim(), name: f.name.trim() });
      toast.success('Account created. Welcome to ExamPro!');
      navigate(dashboardPath(user.role), { replace: true });
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <Shell title="Create your account" subtitle="Student registration. Teachers are added by an administrator." footer={<>Already registered? <Link className="font-semibold text-brand-400 hover:underline" to="/login">Sign in</Link></>}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full name" error={errors.name}><input className="input" autoComplete="name" value={f.name} onChange={set('name')} /></Field>
        <Field label="Email" error={errors.email}><input type="email" className="input" autoComplete="email" value={f.email} onChange={set('email')} /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Roll number (optional)"><input className="input" value={f.rollNumber} onChange={set('rollNumber')} /></Field>
          <Field label="Course (optional)"><input className="input" placeholder="B.Tech CSE" value={f.course} onChange={set('course')} /></Field>
        </div>
        <Field label="Phone (optional)" error={errors.phone}><input className="input" autoComplete="tel" value={f.phone} onChange={set('phone')} /></Field>
        <Field label="Password" error={errors.password} hint="8+ characters with a letter and a number"><PasswordInput autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
        <Field label="Confirm password" error={errors.confirmPassword}><PasswordInput autoComplete="new-password" value={f.confirmPassword} onChange={set('confirmPassword')} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Create account</button>
      </form>
    </Shell>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [error, setError] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    if (!emailOk(email)) return setError('Enter a valid email address');
    setError(''); setBusy(true);
    try { setDone(await post('/auth/forgot-password', { email })); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Shell title="Reset your password" subtitle="We will generate a reset link for your account." footer={<Link className="font-semibold text-brand-400 hover:underline" to="/login">Back to sign in</Link>}>
      {done ? (
        <div className="glass space-y-3 p-5 text-sm">
          <p className="text-slate-300">{done.message}</p>
          {done.resetUrl && <p className="text-slate-400">Development mode: <a className="break-all text-brand-400 underline" href={done.resetUrl}>open reset link</a>. In production the link goes to your email provider.</p>}
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          <Field label="Email" error={error}><input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Send reset link</button>
        </form>
      )}
    </Shell>
  );
}

export function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [f, setF] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (pwErr(f.password)) er.password = pwErr(f.password);
    if (f.confirm !== f.password) er.confirm = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { await post(`/auth/reset-password/${token}`, { password: f.password }); toast.success('Password updated. Please sign in.'); navigate('/login', { replace: true }); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Shell title="Choose a new password" subtitle="Pick something you have not used before." footer={<Link className="font-semibold text-brand-400 hover:underline" to="/login">Back to sign in</Link>}>
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field label="New password" error={errors.password}><PasswordInput autoComplete="new-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></Field>
        <Field label="Confirm password" error={errors.confirm}><PasswordInput autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Update password</button>
      </form>
    </Shell>
  );
}
