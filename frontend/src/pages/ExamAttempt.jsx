import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, Flag, Send, Timer, ShieldCheck, Clock, Award, ListChecks, MinusCircle, CheckCircle2, Loader2 } from 'lucide-react';
import useFetch from '../hooks/useFetch';
import { get, post, errMsg } from '../services/api';
import { DataState, Modal, Spinner } from '../components/ui';
import Logo from '../components/Logo';
import { clock, fmtDateTime, fmtDuration } from '../utils/format';

/* ---------- Instructions screen ---------- */
export default function ExamAttempt() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(() => get(`/student/exams/${id}`), [id]);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [session, setSession] = useState(null);
  const e = data?.exam;

  const start = async () => {
    setBusy(true);
    try { setSession(await post(`/student/exams/${id}/start`)); } catch (err) {
      toast.error(errMsg(err));
      if (err.response?.data?.expired || err.response?.status === 409) navigate('/student/results', { replace: true });
    } finally { setBusy(false); }
  };

  if (session) return <ExamRoom session={session} onDone={(rid) => navigate(rid ? `/student/results/${rid}` : '/student/results', { replace: true })} />;

  const resume = e?.attemptStatus === 'in_progress';
  const canStart = e && e.status === 'live' && ['not_started', 'in_progress'].includes(e.attemptStatus);
  const rules = [
    'Each question has four options and only one is correct.',
    'Your answers save automatically. You can change them until you submit.',
    'The timer runs on the server. Refreshing the page or changing your device clock will not give you extra time.',
    'When time runs out the exam is submitted automatically with the answers saved so far.',
    e?.negativeMarking ? `Negative marking applies: a wrong answer deducts ${e.negativeMarking * 100}% of that question's marks.` : 'There is no negative marking.',
    'You can attempt this exam only once.',
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-8 flex items-center justify-between"><Logo to="/student/dashboard" /><Link to="/student/exams" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" />Back to exams</Link></div>
      <DataState loading={loading} error={error} onRetry={reload}>
        {e && (
          <div className="glass p-6 sm:p-8">
            <h1 className="text-3xl font-bold">{e.title}</h1>
            <p className="mt-1 text-brand-300">{e.subject}</p>
            {e.description && <p className="mt-3 text-slate-400">{e.description}</p>}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[[Clock, 'Duration', fmtDuration(e.duration)], [Award, 'Total marks', e.totalMarks], [ListChecks, 'Questions', e.questionCount], [MinusCircle, 'Negative', e.negativeMarking ? `${e.negativeMarking * 100}%` : 'None']].map(([I, k, v]) => <div key={k} className="rounded-xl border border-white/10 bg-white/5 p-3"><I className="mb-1 h-4 w-4 text-brand-300" /><p className="text-xs text-slate-500">{k}</p><p className="font-bold text-white">{v}</p></div>)}
            </div>
            <h2 className="mb-3 mt-8 text-lg font-bold">Instructions</h2>
            <ul className="space-y-2 text-sm text-slate-300">{rules.map((r) => <li key={r} className="flex gap-2"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />{r}</li>)}</ul>
            {e.instructions && <p className="mt-4 whitespace-pre-line rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">{e.instructions}</p>}
            {canStart ? (
              <div className="mt-8">
                {!resume && <label className="mb-5 flex cursor-pointer items-center gap-3 text-sm"><input type="checkbox" className="h-4 w-4 accent-brand-500" checked={agree} onChange={(x) => setAgree(x.target.checked)} />I have read the instructions and I am ready to begin.</label>}
                <button className="btn-primary w-full py-3.5 text-base" disabled={busy || (!resume && !agree)} onClick={start}>{busy ? <Spinner className="h-4 w-4" /> : <Timer className="h-4 w-4" />}{resume ? 'Resume exam' : 'Start exam'}</button>
              </div>
            ) : (
              <p className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4 text-sm text-slate-300">
                {e.attemptStatus === 'submitted' ? 'You have already submitted this exam.' : e.status === 'upcoming' ? `This exam opens on ${fmtDateTime(e.startTime)}.` : 'This exam is closed.'}
                {e.resultId && <> <Link className="font-semibold text-brand-400 underline" to={`/student/results/${e.resultId}`}>View your result</Link></>}
              </p>
            )}
          </div>
        )}
      </DataState>
    </div>
  );
}

/* ---------- Exam room ---------- */
function ExamRoom({ session, onDone }) {
  const { attemptId, exam, questions, expiresAt, serverTime } = session;
  // Offset between the server clock and this device, so tampering with the local clock gains nothing
  const offset = useRef(new Date(serverTime).getTime() - Date.now());
  const deadline = new Date(expiresAt).getTime();
  const left = () => deadline - (Date.now() + offset.current);

  const [remaining, setRemaining] = useState(left());
  const [index, setIndex] = useState(0);
  const [state, setState] = useState(() => Object.fromEntries(questions.map((q) => [q.id, { selected: q.selected, marked: q.marked }])));
  const [pending, setPending] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const submit = useCallback(async (auto = false) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true); setConfirm(false);
    if (auto) toast('Time is up. Submitting your exam...', { icon: '⏱️' });
    try {
      const answers = Object.entries(stateRef.current).map(([questionId, v]) => ({ questionId, selected: v.selected, marked: v.marked }));
      const res = await post(`/student/attempts/${attemptId}/submit`, { answers });
      toast.success('Exam submitted');
      onDone(res.resultId);
    } catch (err) {
      submittedRef.current = false; setSubmitting(false);
      toast.error(errMsg(err));
    }
  }, [attemptId, onDone]);

  useEffect(() => {
    const t = setInterval(() => { const r = left(); setRemaining(r); if (r <= 0) submit(true); }, 500);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submit]);

  useEffect(() => {
    const warn = (e) => { if (!submittedRef.current) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  const save = async (qid, patch) => {
    setState((s) => ({ ...s, [qid]: { ...s[qid], ...patch } }));
    setPending((p) => p + 1);
    try { await post(`/student/attempts/${attemptId}/answers`, { answers: [{ questionId: qid, ...patch }] }); } catch (err) {
      if (err.response?.data?.expired || err.response?.data?.submitted) submit(true);
      else toast.error('Could not save your last change. It will be sent when you submit.');
    } finally { setPending((p) => p - 1); }
  };

  const q = questions[index];
  const cur = state[q.id];
  const counts = useMemo(() => {
    const vals = Object.values(state);
    const answered = vals.filter((v) => v.selected !== null && v.selected !== undefined).length;
    return { answered, unanswered: questions.length - answered, marked: vals.filter((v) => v.marked).length };
  }, [state, questions.length]);
  const low = remaining < 60000;

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-navy-950/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <div className="min-w-0"><p className="truncate font-display font-bold text-white">{exam.title}</p><p className="flex items-center gap-1.5 text-xs text-slate-500">{pending > 0 ? <><Loader2 className="h-3.5 w-3.5 animate-spin" />Saving...</> : <><CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />All answers saved</>}</p></div>
          <div className="flex items-center gap-3">
            <div className={`flex items-center gap-2 rounded-xl border px-4 py-2 font-display text-lg font-bold tabular-nums ${low ? 'animate-pulse border-rose-500/50 bg-rose-500/10 text-rose-300' : 'border-white/10 bg-white/5 text-white'}`} role="timer" aria-live="off"><Timer className="h-5 w-5" />{clock(remaining)}</div>
            <button className="btn-primary" onClick={() => setConfirm(true)} disabled={submitting}>{submitting ? <Spinner className="h-4 w-4" /> : <Send className="h-4 w-4" />}Submit</button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[1fr_300px]">
        <div className="glass p-6 sm:p-8">
          <div className="mb-5 flex items-center justify-between text-sm"><span className="font-semibold text-brand-300">Question {index + 1} of {questions.length}</span><span className="text-slate-400">{q.marks} {q.marks === 1 ? 'mark' : 'marks'}</span></div>
          <h2 className="whitespace-pre-line text-xl font-semibold leading-relaxed text-white">{q.text}</h2>
          <div className="mt-6 space-y-3" role="radiogroup" aria-label="Answer options">
            {q.options.map((o, i) => {
              const on = cur.selected === i;
              return (
                <button key={i} role="radio" aria-checked={on} onClick={() => save(q.id, { selected: on ? null : i })} className={`flex w-full items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition ${on ? 'border-brand-400 bg-brand-500/15 text-white ring-1 ring-brand-400/50' : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.06]'}`}>
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg text-sm font-bold ${on ? 'bg-brand-500 text-white' : 'bg-white/10 text-slate-300'}`}>{'ABCD'[i]}</span>{o}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-slate-500">Select the chosen option again to clear your answer.</p>
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <button className="btn-ghost" onClick={() => setIndex(index - 1)} disabled={index === 0}><ArrowLeft className="h-4 w-4" />Previous</button>
            <button onClick={() => save(q.id, { marked: !cur.marked })} className={`btn ${cur.marked ? 'border border-amber-400/50 bg-amber-500/15 text-amber-300' : 'btn-ghost'}`} aria-pressed={cur.marked}><Flag className="h-4 w-4" />{cur.marked ? 'Marked for review' : 'Mark for review'}</button>
            {index < questions.length - 1 ? <button className="btn-primary" onClick={() => setIndex(index + 1)}>Next<ArrowRight className="h-4 w-4" /></button> : <button className="btn-primary" onClick={() => setConfirm(true)}>Finish<Send className="h-4 w-4" /></button>}
          </div>
        </div>

        <aside className="glass h-fit p-5 lg:sticky lg:top-24">
          <h3 className="font-bold">Question navigator</h3>
          <div className="mt-4 grid grid-cols-5 gap-2">
            {questions.map((x, i) => {
              const s = state[x.id]; const answered = s.selected !== null && s.selected !== undefined;
              const tone = s.marked ? 'bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/40' : answered ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/5 text-slate-400';
              return <button key={x.id} onClick={() => setIndex(i)} aria-label={`Go to question ${i + 1}${answered ? ', answered' : ', not answered'}${s.marked ? ', marked' : ''}`} className={`grid h-10 place-items-center rounded-lg text-sm font-semibold transition hover:brightness-125 ${tone} ${i === index ? 'outline outline-2 outline-brand-400' : ''}`}>{i + 1}</button>;
            })}
          </div>
          <ul className="mt-5 space-y-2 text-xs text-slate-400">
            <li className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-emerald-500/40" />Answered ({counts.answered})</li>
            <li className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-white/15" />Not answered ({counts.unanswered})</li>
            <li className="flex items-center gap-2"><i className="h-3 w-3 rounded bg-amber-500/50" />Marked for review ({counts.marked})</li>
          </ul>
        </aside>
      </div>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Submit your exam?">
        <p className="text-sm text-slate-300">You answered <b className="text-white">{counts.answered}</b> of {questions.length} questions.{counts.unanswered > 0 && <> <b className="text-amber-300">{counts.unanswered}</b> unanswered.</>}{counts.marked > 0 && <> <b className="text-amber-300">{counts.marked}</b> marked for review.</>} You cannot change answers after submitting.</p>
        <div className="mt-6 flex justify-end gap-3"><button className="btn-ghost" onClick={() => setConfirm(false)}>Keep working</button><button className="btn-primary" onClick={() => submit(false)}>Submit exam</button></div>
      </Modal>
    </div>
  );
}
