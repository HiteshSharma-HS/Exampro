import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Quote, BookOpen, CheckCircle2, Clock3 } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip } from 'recharts';
import { SectionTitle } from './Sections';

const perf = [['Jan', 58], ['Feb', 64], ['Mar', 61], ['Apr', 72], ['May', 78], ['Jun', 84]].map(([m, s]) => ({ m, s }));

export function DashboardPreview() {
  return (
    <section className="border-y border-white/10 bg-navy-900/40 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle title="Your dashboard at a glance" text="A preview of the student dashboard. All figures shown are sample data." />
        <div className="glass mx-auto max-w-5xl p-4 sm:p-6">
          <div className="mb-5 flex items-center justify-between"><div><p className="text-xs text-slate-500">Sample data</p><h3 className="text-lg font-bold">Welcome back, Aarav</h3></div><div className="flex gap-1.5" aria-hidden><i className="h-3 w-3 rounded-full bg-rose-400/70" /><i className="h-3 w-3 rounded-full bg-amber-400/70" /><i className="h-3 w-3 rounded-full bg-emerald-400/70" /></div></div>
          <div className="grid gap-3 sm:grid-cols-4">
            {[['Upcoming', '3'], ['Completed', '12'], ['Average score', '78%'], ['Attempted', '14']].map(([k, v]) => <div key={k} className="rounded-xl border border-white/10 bg-white/5 p-4"><p className="text-xs text-slate-500">{k}</p><p className="font-display text-2xl font-bold text-white">{v}</p></div>)}
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 lg:col-span-3">
              <p className="mb-3 text-sm font-semibold">Performance graph</p>
              <div className="h-48"><ResponsiveContainer width="100%" height="100%"><LineChart data={perf}><XAxis dataKey="m" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} /><YAxis hide domain={[40, 100]} /><Tooltip contentStyle={{ background: '#0a1128', border: '1px solid rgba(255,255,255,.12)', borderRadius: 12, fontSize: 12 }} /><Line type="monotone" dataKey="s" name="Score %" stroke="#818cf8" strokeWidth={3} dot={{ r: 4, fill: '#818cf8' }} /></LineChart></ResponsiveContainer></div>
            </div>
            <div className="space-y-3 lg:col-span-2">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="mb-3 text-sm font-semibold">Upcoming examinations</p>{[['Operating Systems', 'Mon, 10:00'], ['DBMS Quiz', 'Wed, 14:00']].map(([t, d]) => <div key={t} className="flex items-center gap-3 py-1.5 text-sm"><BookOpen className="h-4 w-4 text-brand-300" /><span className="flex-1">{t}</span><span className="text-xs text-slate-500">{d}</span></div>)}</div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4"><p className="mb-3 text-sm font-semibold">Recent results</p>{[['Data Structures', '42/50'], ['Networks', '35/40']].map(([t, d]) => <div key={t} className="flex items-center gap-3 py-1.5 text-sm"><CheckCircle2 className="h-4 w-4 text-emerald-400" /><span className="flex-1">{t}</span><span className="font-semibold text-white">{d}</span></div>)}</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const quotes = [
  ['The timer and autosave removed the stress of connection drops during our internal test.', 'Sample student', 'B.Tech, 2nd year'],
  ['I created a 30-question quiz in minutes and saw the score distribution right after it closed.', 'Sample teacher', 'Computer Science'],
  ['Managing teachers and viewing every result from one admin screen saves hours each week.', 'Sample administrator', 'Exam cell'],
];
export function Testimonials() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <SectionTitle title="What people say" text="Sample testimonials shown for demonstration. They are not real customer reviews." />
      <div className="grid gap-5 md:grid-cols-3">
        {quotes.map(([q, n, r]) => (
          <figure key={n} className="glass flex flex-col p-6">
            <Quote className="h-7 w-7 text-violet-400" />
            <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-300">{q}</blockquote>
            <figcaption className="mt-6 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-sm font-bold text-white">{n.split(' ')[1][0].toUpperCase()}</span><div><p className="text-sm font-semibold text-white">{n}</p><p className="text-xs text-slate-500">{r}</p></div></figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const faqs = [
  ['How do I register?', 'Select Get Started, fill in your details and create a password. Student accounts are active immediately. Teacher and admin accounts are created by an administrator.'],
  ['How can I attempt an exam?', 'Sign in, open Exams on your dashboard and start any live exam. Read the instructions, then begin. Your answers save automatically as you go.'],
  ['Are results generated automatically?', 'Yes. Scoring happens on the server the moment you submit or time runs out, including negative marking if the exam uses it.'],
  ['Can I download my results?', 'Yes. Open any result and choose Download PDF to get a formatted copy.'],
  ['Is the platform secure?', 'Passwords are hashed, access is role-based, and correct answers are never sent to your browser before you submit. The exam timer is enforced on the server.'],
];
export function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="border-t border-white/10 bg-navy-900/40 py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6">
        <SectionTitle title="Frequently asked questions" text="Quick answers before you get started." />
        <div className="space-y-3">
          {faqs.map(([q, a], i) => (
            <div key={q} className="glass overflow-hidden">
              <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-white" aria-expanded={open === i} onClick={() => setOpen(open === i ? -1 : i)}>
                {q}<ChevronDown className={`h-5 w-5 shrink-0 text-slate-400 transition ${open === i ? 'rotate-180' : ''}`} />
              </button>
              {open === i && <p className="px-5 pb-5 text-sm leading-relaxed text-slate-400">{a}</p>}
            </div>
          ))}
        </div>
        <div className="mt-12 text-center"><Link to="/register" className="btn-primary px-8 py-3.5">Create your free account</Link></div>
      </div>
    </section>
  );
}
