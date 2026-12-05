import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Target, Lock, Users2, Compass } from 'lucide-react';
import { post, errMsg } from '../services/api';
import { Field, Spinner } from '../components/ui';

export function About() {
  const items = [[Target, 'Our purpose', 'Make online assessment fair, simple and fast for institutions of every size.'], [Lock, 'Built on trust', 'Scoring and timing live on the server, so results can be relied on.'], [Users2, 'Three roles, one platform', 'Admins govern, teachers create and analyse, students learn and improve.']];
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-32 sm:px-6">
      <h1 className="text-4xl font-bold">About ExamPro</h1>
      <p className="mt-5 max-w-2xl text-lg text-slate-400">ExamPro is an online examination platform built as a full-stack project with React, Node.js, Express and MongoDB. It covers the full exam cycle: creating question banks, scheduling, timed attempts, automatic evaluation and analytics.</p>
      <div className="mt-12 grid gap-5 md:grid-cols-3">{items.map(([I, t, d]) => <div key={t} className="glass p-6"><I className="h-7 w-7 text-brand-400" /><h3 className="mt-4 font-bold">{t}</h3><p className="mt-2 text-sm text-slate-400">{d}</p></div>)}</div>
      <div className="mt-12"><Link to="/register" className="btn-primary">Get Started Free</Link></div>
    </div>
  );
}

export function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) er.email = 'Enter a valid email';
    if (form.message.trim().length < 10) er.message = 'Message must be at least 10 characters';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { const r = await post('/public/contact', form); toast.success(r.message); setForm({ name: '', email: '', message: '' }); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <div className="mx-auto max-w-2xl px-4 pb-24 pt-32 sm:px-6">
      <h1 className="text-4xl font-bold">Contact us</h1>
      <p className="mt-3 text-slate-400">Questions about the platform? Send a message and we will reply by email.</p>
      <form onSubmit={submit} noValidate className="glass mt-8 space-y-5 p-6">
        <Field label="Name" error={errors.name}><input className="input" value={form.name} onChange={set('name')} /></Field>
        <Field label="Email" error={errors.email}><input type="email" className="input" value={form.email} onChange={set('email')} /></Field>
        <Field label="Message" error={errors.message}><textarea rows={5} className="input" value={form.message} onChange={set('message')} /></Field>
        <button className="btn-primary w-full" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Send message</button>
      </form>
    </div>
  );
}

export function Legal({ type }) {
  const privacy = type === 'privacy';
  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-32 sm:px-6">
      <h1 className="text-4xl font-bold">{privacy ? 'Privacy Policy' : 'Terms and Conditions'}</h1>
      <p className="mt-2 text-sm text-slate-500">Template text for a college project. Replace it with your institution's approved policy before real use.</p>
      <div className="mt-8 space-y-5 text-slate-400">
        {privacy ? (<><p>ExamPro stores the details you give at registration (name, email, optional roll number, course and phone) and your exam activity (answers, scores and timings).</p><p>Passwords are stored only as salted hashes. Your data is used to run exams, show your results and produce analytics for your teachers and administrators.</p><p>We do not sell personal data. You can ask an administrator to delete your account and its records.</p></>) : (<><p>By using ExamPro you agree to attempt exams honestly and not to share exam content, attempt exams on behalf of others or try to bypass the platform's security.</p><p>Each student has one attempt per exam unless an administrator decides otherwise. Time limits are enforced by the server and submissions are final.</p><p>Accounts that break these rules may be disabled by an administrator.</p></>)}
      </div>
    </div>
  );
}

export function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="grid min-h-screen place-items-center px-4 text-center">
      <div>
        <Compass className="mx-auto h-12 w-12 text-brand-400" />
        <p className="mt-6 bg-gradient-to-r from-brand-400 to-violet-400 bg-clip-text font-display text-7xl font-extrabold text-transparent">404</p>
        <h1 className="mt-3 text-2xl font-bold">This page does not exist</h1>
        <p className="mt-2 text-slate-400">The link may be broken or the page may have moved.</p>
        <div className="mt-8 flex justify-center gap-3"><button onClick={() => navigate(-1)} className="btn-ghost">Go back</button><Link to="/" className="btn-primary">Back to home</Link></div>
      </div>
    </div>
  );
}
