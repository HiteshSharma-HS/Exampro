import { Link } from 'react-router-dom';
import { Users, GraduationCap, FileCheck2, Trophy, ShieldCheck, Timer, ClipboardCheck, Zap, LineChart, Shuffle, MinusCircle, FileDown, UserPlus, Search, PenLine, BarChart3, CalendarDays, Clock, Award } from 'lucide-react';
import useFetch from '../../hooks/useFetch';
import useCountUp from '../../hooks/useCountUp';
import { get } from '../../services/api';
import { DataState, Badge } from '../ui';
import { fmtDateTime, fmtDuration, statusTone } from '../../utils/format';

export const SectionTitle = ({ title, text }) => (
  <div className="mx-auto mb-14 max-w-2xl text-center">
    <h2 className="text-3xl font-bold sm:text-4xl">{title}</h2>
    <p className="mt-4 text-slate-400">{text}</p>
  </div>
);

function Stat({ icon: Icon, label, value, suffix = '', tone }) {
  const [n, ref] = useCountUp(value);
  return (
    <div ref={ref} className="glass p-6 text-center">
      <div className={`mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl ${tone}`}><Icon className="h-6 w-6" /></div>
      <p className="font-display text-3xl font-extrabold text-white">{n.toLocaleString('en-IN')}{suffix}</p>
      <p className="mt-1 text-sm text-slate-400">{label}</p>
    </div>
  );
}

export function Stats() {
  const { data } = useFetch(() => get('/public/stats'), []);
  const s = data || { demo: true, students: 12500, teachers: 480, exams: 3200, successRate: 94 };
  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6" aria-label="Platform statistics">
      <div key={String(!!data)} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Total students" value={s.students} tone="bg-blue-500/15 text-blue-300" />
        <Stat icon={GraduationCap} label="Registered teachers" value={s.teachers} tone="bg-violet-500/15 text-violet-300" />
        <Stat icon={FileCheck2} label="Examinations conducted" value={s.exams} tone="bg-emerald-500/15 text-emerald-300" />
        <Stat icon={Trophy} label="Success rate" value={s.successRate} suffix="%" tone="bg-amber-500/15 text-amber-300" />
      </div>
      {s.demo && <p className="mt-4 text-center text-xs text-slate-500">These are sample values. Live numbers replace them as soon as students and exams are added.</p>}
    </section>
  );
}

const features = [
  [ShieldCheck, 'Secure Online Examinations', 'Role-based access, protected routes and server-side validation keep every attempt safe.'],
  [Timer, 'Smart Countdown Timer', 'The timer is checked against the server start time, so refreshing or editing the clock changes nothing.'],
  [ClipboardCheck, 'Automatic Evaluation', 'Answers are checked on the server. Correct answers never reach the student before submission.'],
  [Zap, 'Instant Result Generation', 'Scores, correct and wrong counts and pass status appear the moment an exam ends.'],
  [LineChart, 'Performance Analytics', 'Charts show trends, score distribution and participation for students, teachers and admins.'],
  [Shuffle, 'Randomized Questions', 'Question order and answer options are shuffled for every student.'],
  [MinusCircle, 'Negative Marking', 'Choose how much a wrong answer deducts, from none up to the full question marks.'],
  [FileDown, 'PDF Result Download', 'Students can download a clean, shareable PDF of any result.'],
];
export function Features() {
  return (
    <section id="features" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <SectionTitle title="Everything an exam day needs" text="From scheduling to scoring, each part of the exam is handled for you." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {features.map(([Icon, title, text]) => (
          <div key={title} className="glass group p-6 transition hover:-translate-y-1 hover:border-brand-400/40">
            <div className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-brand-500/25 to-violet-500/25 text-brand-300 transition group-hover:scale-110"><Icon className="h-6 w-6" /></div>
            <h3 className="text-base font-bold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

const steps = [
  [UserPlus, 'Create Your Account', 'Register as a student in under a minute.'],
  [Search, 'Explore Available Exams', 'Browse upcoming and live exams from your dashboard.'],
  [PenLine, 'Attempt Your Examination', 'Answer with a live timer, review marks and autosave.'],
  [BarChart3, 'View Your Results', 'See your score, review answers and download a PDF.'],
];
export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-y border-white/10 bg-navy-900/40 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <SectionTitle title="How it works" text="Four steps from sign-up to results." />
        <ol className="relative grid gap-10 md:grid-cols-4">
          <div className="absolute left-0 right-0 top-8 hidden h-px bg-gradient-to-r from-transparent via-brand-500/50 to-transparent md:block" aria-hidden />
          {steps.map(([Icon, title, text], i) => (
            <li key={title} className="relative text-center">
              <div className="relative mx-auto mb-5 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-glow"><Icon className="h-7 w-7 text-white" /><span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-navy-950 text-xs font-bold ring-2 ring-brand-400">{i + 1}</span></div>
              <h3 className="text-base font-bold">{title}</h3>
              <p className="mx-auto mt-2 max-w-[14rem] text-sm text-slate-400">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function UpcomingExams() {
  const { data, loading, error, reload } = useFetch(() => get('/public/exams'), []);
  const exams = data?.exams || [];
  return (
    <section id="upcoming" className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <SectionTitle title="Upcoming examinations" text="Public schedule only. Questions and answer keys are never shown here." />
      <div className="glass overflow-hidden">
        <DataState loading={loading} error={error} onRetry={reload} empty={!exams.length} emptyProps={{ icon: CalendarDays, title: 'No exams scheduled yet', text: 'Published exams will appear here. Create an account to get notified on your dashboard.', action: <Link to="/register" className="btn-primary">Create account</Link> }}>
          <div className="grid gap-px bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {exams.map((e) => (
              <div key={e.id} className="bg-navy-900/80 p-6">
                <div className="flex items-start justify-between gap-3"><h3 className="text-base font-bold">{e.title}</h3><Badge tone={statusTone[e.status]}>{e.status}</Badge></div>
                <p className="mt-1 text-sm text-brand-300">{e.subject}</p>
                <ul className="mt-4 space-y-2 text-sm text-slate-400">
                  <li className="flex items-center gap-2"><CalendarDays className="h-4 w-4" />{fmtDateTime(e.startTime)}</li>
                  <li className="flex items-center gap-2"><Clock className="h-4 w-4" />{fmtDuration(e.duration)}</li>
                  <li className="flex items-center gap-2"><Award className="h-4 w-4" />{e.totalMarks} marks</li>
                </ul>
              </div>
            ))}
          </div>
        </DataState>
      </div>
    </section>
  );
}
