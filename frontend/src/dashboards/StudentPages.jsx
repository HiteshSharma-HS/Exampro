import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { CalendarClock, PlayCircle, CheckCircle2, Target, ListChecks, Download, Trophy, History, BookOpen, ArrowLeft, Clock, Award, Check, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import { get, downloadFile, errMsg } from '../services/api';
import { Badge, DataState, PageHeader, StatCard, Spinner } from '../components/ui';
import { ChartCard, Lines } from '../components/charts';
import { fmtDateTime, fmtDuration, fmtSeconds, statusTone } from '../utils/format';

export function ExamCard({ e }) {
  const live = e.status === 'live';
  let action;
  if (e.attemptStatus === 'submitted') action = e.resultId ? <Link to={`/student/results/${e.resultId}`} className="btn-ghost btn-sm">View result</Link> : <span className="text-xs text-slate-500">Result pending</span>;
  else if (e.attemptStatus === 'in_progress' && live) action = <Link to={`/student/exam/${e.id}`} className="btn-primary btn-sm"><PlayCircle className="h-4 w-4" />Resume exam</Link>;
  else if (live) action = <Link to={`/student/exam/${e.id}`} className="btn-primary btn-sm"><PlayCircle className="h-4 w-4" />Start exam</Link>;
  else if (e.status === 'upcoming') action = <span className="text-xs text-slate-400">Opens {fmtDateTime(e.startTime)}</span>;
  else action = <Badge tone={statusTone.missed}>Missed</Badge>;
  return (
    <div className="glass flex flex-col p-5">
      <div className="flex items-start justify-between gap-3"><h3 className="font-bold text-white">{e.title}</h3><Badge tone={statusTone[e.status]}>{e.status}</Badge></div>
      <p className="mt-0.5 text-sm text-brand-300">{e.subject}</p>
      <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-400">
        <li className="flex items-center gap-1.5"><Clock className="h-4 w-4" />{fmtDuration(e.duration)}</li>
        <li className="flex items-center gap-1.5"><Award className="h-4 w-4" />{e.totalMarks} marks</li>
        <li className="flex items-center gap-1.5"><ListChecks className="h-4 w-4" />{e.questionCount} questions</li>
      </ul>
      <p className="mt-2 text-xs text-slate-500">{fmtDateTime(e.startTime)} to {fmtDateTime(e.endTime)}</p>
      <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">{e.percentage != null ? <span className={`text-sm font-semibold ${e.passed ? 'text-emerald-300' : 'text-rose-300'}`}>{e.percentage}%</span> : <span />}{action}</div>
    </div>
  );
}

export function StudentDashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useFetch(() => get('/student/dashboard'), []);
  const s = data?.stats;
  return (
    <>
      <PageHeader title={`Welcome back, ${user.name.split(' ')[0]}`} subtitle="Here is where your exams stand" />
      <DataState loading={loading} error={error} onRetry={reload}>
        {data && (<>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard icon={CalendarClock} label="Upcoming exams" value={s.upcoming} tone="amber" />
            <StatCard icon={PlayCircle} label="Available now" value={s.available} tone="emerald" />
            <StatCard icon={Target} label="Average score" value={`${s.averageScore}%`} tone="violet" />
            <StatCard icon={ListChecks} label="Exams attempted" value={s.attempted} hint={`${s.completed} completed`} tone="blue" />
          </div>
          <div className="mt-6 grid gap-5 lg:grid-cols-5">
            <div className="lg:col-span-3"><ChartCard title="Performance" subtitle="Your last 10 scores (%)" empty={!data.performance.length}><Lines data={data.performance} x="name" y="score" /></ChartCard></div>
            <div className="glass p-5 lg:col-span-2">
              <h3 className="font-bold">Recent results</h3>
              {!data.recentResults.length ? <p className="mt-6 text-sm text-slate-500">No results yet. Your scores will show up here.</p> : (
                <ul className="mt-3 divide-y divide-white/5">{data.recentResults.map((r) => (
                  <li key={r.id}><Link to={`/student/results/${r.id}`} className="flex items-center justify-between gap-3 py-3 hover:text-white"><span className="min-w-0"><span className="block truncate text-sm font-medium text-white">{r.exam?.title}</span><span className="text-xs text-slate-500">{fmtDateTime(r.submittedAt)}</span></span><span className={`text-sm font-bold ${r.passed ? 'text-emerald-300' : 'text-rose-300'}`}>{r.score}/{r.totalMarks}</span></Link></li>
                ))}</ul>
              )}
            </div>
          </div>
          <h2 className="mb-4 mt-8 text-xl font-bold">Available now</h2>
          {data.available.length ? <div className="grid gap-4 md:grid-cols-2">{data.available.map((e) => <ExamCard key={e.id} e={e} />)}</div> : <p className="glass p-6 text-sm text-slate-400">Nothing is open right now. Check back when an exam starts.</p>}
          <h2 className="mb-4 mt-8 text-xl font-bold">Upcoming examinations</h2>
          {data.upcoming.length ? <div className="grid gap-4 md:grid-cols-2">{data.upcoming.map((e) => <ExamCard key={e.id} e={e} />)}</div> : <p className="glass p-6 text-sm text-slate-400">No upcoming exams are scheduled.</p>}
        </>)}
      </DataState>
    </>
  );
}

const tabs = [['live', 'Available'], ['upcoming', 'Upcoming'], ['done', 'Completed'], ['missed', 'Missed']];
export function StudentExams() {
  const { data, loading, error, reload } = useFetch(() => get('/student/exams'), []);
  const [tab, setTab] = useState('live');
  const exams = (data?.exams || []).filter((e) => (tab === 'done' ? e.attemptStatus === 'submitted' : tab === 'missed' ? e.attemptStatus === 'missed' : e.attemptStatus !== 'submitted' && e.status === tab));
  return (
    <>
      <PageHeader title="Examinations" subtitle="Everything published for you" />
      <div className="mb-5 flex gap-2 overflow-x-auto" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === k ? 'bg-gradient-to-r from-brand-500 to-violet-500 text-white' : 'border border-white/10 text-slate-400 hover:text-white'}`}>{l}</button>)}</div>
      <DataState loading={loading} error={error} onRetry={reload} empty={!exams.length} emptyProps={{ icon: BookOpen, title: 'No exams here', text: 'Nothing matches this tab right now.' }}>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{exams.map((e) => <ExamCard key={e.id} e={e} />)}</div>
      </DataState>
    </>
  );
}

function DownloadPdf({ id }) {
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { await downloadFile(`/student/results/${id}/pdf`, 'ExamPro-Result.pdf'); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  return <button className="btn-ghost btn-sm" onClick={go} disabled={busy}>{busy ? <Spinner className="h-4 w-4" /> : <Download className="h-4 w-4" />}Download PDF</button>;
}

export function StudentResults() {
  const { data, loading, error, reload } = useFetch(() => get('/student/results'), []);
  const rows = data?.results || [];
  return (
    <>
      <PageHeader title="My results" subtitle="Every exam you have completed" />
      <div className="glass overflow-x-auto">
        <DataState loading={loading} error={error} onRetry={reload} empty={!rows.length} emptyProps={{ icon: Trophy, title: 'No results yet', text: 'Complete an exam and your result will appear here.', action: <Link to="/student/exams" className="btn-primary">Browse exams</Link> }}>
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-white/10"><tr>{['Exam', 'Score', 'Percent', 'Outcome', 'Date', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">{rows.map((r) => (
              <tr key={r.id} className="hover:bg-white/[0.03]">
                <td className="td"><Link to={`/student/results/${r.id}`} className="font-medium text-white hover:underline">{r.exam?.title}</Link><p className="text-xs text-slate-500">{r.exam?.subject}</p></td>
                <td className="td">{r.score}/{r.totalMarks}</td><td className="td font-semibold text-white">{r.percentage}%</td>
                <td className="td"><Badge tone={r.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}>{r.passed ? 'Passed' : 'Failed'}</Badge></td>
                <td className="td text-slate-400">{fmtDateTime(r.submittedAt)}</td>
                <td className="td"><DownloadPdf id={r.id} /></td>
              </tr>
            ))}</tbody>
          </table>
        </DataState>
      </div>
    </>
  );
}

export function ResultDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useFetch(() => get(`/student/results/${id}`), [id]);
  const r = data?.result;
  return (
    <>
      <Link to="/student/results" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" />All results</Link>
      <DataState loading={loading} error={error} onRetry={reload}>
        {r && (<>
          <PageHeader title={r.exam?.title} subtitle={r.exam?.subject} action={<DownloadPdf id={r.id} />} />
          <div className={`glass mb-6 flex flex-wrap items-center justify-between gap-6 p-6 ${r.passed ? 'ring-1 ring-emerald-500/30' : 'ring-1 ring-rose-500/30'}`}>
            <div><p className="text-sm text-slate-400">Your score</p><p className="font-display text-5xl font-extrabold text-white">{r.score}<span className="text-2xl text-slate-500"> / {r.totalMarks}</span></p></div>
            <div className="text-right"><p className="font-display text-3xl font-bold text-white">{r.percentage}%</p><Badge tone={r.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}>{r.passed ? 'Passed' : 'Not passed'} (pass mark {r.passPercentage}%)</Badge></div>
          </div>
          <div className="mb-8 grid gap-4 sm:grid-cols-4">
            <StatCard icon={Check} label="Correct" value={r.correct} tone="emerald" /><StatCard icon={X} label="Wrong" value={r.wrong} tone="rose" />
            <StatCard icon={ListChecks} label="Unanswered" value={r.unanswered} tone="amber" /><StatCard icon={Clock} label="Time taken" value={fmtSeconds(r.timeTakenSeconds)} tone="blue" />
          </div>
          <h2 className="mb-4 text-xl font-bold">Answer review</h2>
          <div className="space-y-4">{data.review.map((q) => (
            <div key={q.number} className="glass p-5">
              <div className="flex items-start justify-between gap-3"><p className="font-semibold text-white"><span className="mr-2 text-brand-300">Q{q.number}.</span>{q.text}</p><Badge tone={q.selected == null ? 'bg-amber-500/15 text-amber-300' : q.isCorrect ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}>{q.selected == null ? 'Skipped' : q.isCorrect ? `+${q.marks}` : q.marks}</Badge></div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">{q.options.map((o, j) => (
                <li key={j} className={`rounded-lg border px-3 py-2 text-sm ${j === q.correct ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : j === q.selected ? 'border-rose-500/40 bg-rose-500/10 text-rose-200' : 'border-white/10 text-slate-300'}`}><b className="mr-2">{'ABCD'[j]}</b>{o}{j === q.selected && <span className="ml-2 text-xs">(your answer)</span>}</li>
              ))}</ul>
              {q.explanation && <p className="mt-3 text-sm text-slate-400">{q.explanation}</p>}
            </div>
          ))}</div>
        </>)}
      </DataState>
    </>
  );
}

export function StudentHistory() {
  const { data, loading, error, reload } = useFetch(() => get('/student/history'), []);
  const rows = data?.history || [];
  return (
    <>
      <PageHeader title="Exam history" subtitle="All of your attempts" />
      <div className="glass overflow-x-auto">
        <DataState loading={loading} error={error} onRetry={reload} empty={!rows.length} emptyProps={{ icon: History, title: 'No attempts yet', text: 'When you start an exam it is recorded here.' }}>
          <table className="w-full min-w-[640px]">
            <thead className="border-b border-white/10"><tr>{['Exam', 'Started', 'Status', 'Score', ''].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">{rows.map((h) => (
              <tr key={h.id} className="hover:bg-white/[0.03]">
                <td className="td font-medium text-white">{h.exam?.title || 'Deleted exam'}</td><td className="td text-slate-400">{fmtDateTime(h.startedAt)}</td>
                <td className="td"><Badge tone={statusTone[h.status]}>{h.status === 'in_progress' ? 'In progress' : 'Submitted'}</Badge></td>
                <td className="td">{h.score != null ? `${h.score}/${h.totalMarks} (${h.percentage}%)` : '-'}</td>
                <td className="td">{h.resultId ? <Link to={`/student/results/${h.resultId}`} className="btn-ghost btn-sm">View</Link> : h.status === 'in_progress' ? <Link to={`/student/exam/${h.exam?._id}`} className="btn-primary btn-sm">Resume</Link> : null}</td>
              </tr>
            ))}</tbody>
          </table>
        </DataState>
      </div>
    </>
  );
}
