import { useState, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, ListPlus, Search, Download, FileText, HelpCircle, ArrowLeft, Rocket, EyeOff, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import useFetch from '../hooks/useFetch';
import { get, post, put, del, errMsg } from '../services/api';
import { Badge, ConfirmModal, DataState, Field, Modal, PageHeader, Spinner } from '../components/ui';
import { fmtDateTime, fmtDuration, fmtSeconds, statusTone, toLocalInput, exportCsv } from '../utils/format';

const base = (role) => `/${role}`;

/* ------------------------- Exams (teacher + admin) ------------------------- */
const blank = () => {
  const s = new Date(Date.now() + 3600e3), e = new Date(Date.now() + 8 * 24 * 3600e3);
  return { title: '', subject: '', description: '', instructions: '', startTime: toLocalInput(s), endTime: toLocalInput(e), duration: 30, passPercentage: 40, negativeMarking: 0, shuffleQuestions: true, shuffleOptions: true, teacherId: '' };
};

export function ManageExams() {
  const { user } = useAuth();
  const root = base(user.role);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useFetch(() => get(`${root}/exams`, { q, status }), [q, status]);
  const teachers = useFetch(() => (user.role === 'admin' ? get('/admin/users', { role: 'teacher', limit: 100 }) : Promise.resolve(null)), []);
  const [modal, setModal] = useState(null); // {mode, exam}
  const [form, setForm] = useState(blank());
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const exams = data?.exams || [];

  const open = (exam) => {
    setErrors({});
    setForm(exam ? { ...exam, startTime: toLocalInput(exam.startTime), endTime: toLocalInput(exam.endTime) } : blank());
    setModal({ exam });
  };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.title.trim().length < 3) er.title = 'Title must be at least 3 characters';
    if (!form.subject.trim()) er.subject = 'Subject is required';
    if (!form.startTime) er.startTime = 'Choose a start time';
    if (!form.endTime) er.endTime = 'Choose an end time';
    if (form.startTime && form.endTime && new Date(form.endTime) <= new Date(form.startTime)) er.endTime = 'End time must be after start time';
    if (!(Number(form.duration) >= 1 && Number(form.duration) <= 600)) er.duration = 'Duration must be 1-600 minutes';
    if (Number(form.passPercentage) < 0 || Number(form.passPercentage) > 100) er.passPercentage = 'Use 0-100';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const payload = { title: form.title, subject: form.subject, description: form.description, instructions: form.instructions, startTime: new Date(form.startTime).toISOString(), endTime: new Date(form.endTime).toISOString(), duration: Number(form.duration), passPercentage: Number(form.passPercentage), negativeMarking: Number(form.negativeMarking), shuffleQuestions: !!form.shuffleQuestions, shuffleOptions: !!form.shuffleOptions };
    if (form.teacherId && !modal.exam) payload.teacherId = form.teacherId;
    try {
      if (modal.exam) await put(`${root}/exams/${modal.exam.id}`, payload); else await post(`${root}/exams`, payload);
      toast.success(modal.exam ? 'Exam updated' : 'Exam created. Add questions next.');
      setModal(null); reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  const toggle = async (exam) => {
    try {
      await put(`${root}/exams/${exam.id}`, { status: exam.status === 'published' ? 'draft' : 'published' });
      toast.success(exam.status === 'published' ? 'Exam unpublished' : 'Exam published'); reload();
    } catch (err) { toast.error(errMsg(err)); }
  };
  const remove = async () => {
    setBusy(true);
    try { await del(`${root}/exams/${toDelete.id}`); toast.success('Exam deleted'); setToDelete(null); reload(); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHeader title="Exams" subtitle={user.role === 'admin' ? 'All exams across teachers' : 'Create, schedule and publish your exams'} action={<button className="btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" />New exam</button>} />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" /><input className="input pl-9" placeholder="Search by title or subject" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exams" /></div>
        <select className="input w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status"><option value="">All statuses</option><option value="draft">Draft</option><option value="published">Published</option></select>
      </div>
      <DataState loading={loading} error={error} onRetry={reload} empty={!exams.length} emptyProps={{ icon: FileText, title: 'No exams yet', text: 'Create your first exam, then add MCQ questions and publish it.', action: <button className="btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" />New exam</button> }}>
        <div className="grid gap-4 lg:grid-cols-2">
          {exams.map((e) => (
            <div key={e.id} className="glass p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0"><h3 className="truncate text-lg font-bold">{e.title}</h3><p className="text-sm text-brand-300">{e.subject}{e.owner && user.role === 'admin' ? ` · ${e.owner}` : ''}</p></div>
                <div className="flex gap-1.5"><Badge tone={statusTone[e.status]}>{e.status}</Badge>{e.status === 'published' && <Badge tone={statusTone[e.status_live]}>{e.status_live}</Badge>}</div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                {[['Questions', e.questionCount], ['Marks', e.totalMarks], ['Duration', fmtDuration(e.duration)], ['Attempts', e.attemptCount]].map(([k, v]) => <div key={k}><dt className="text-xs text-slate-500">{k}</dt><dd className="font-semibold text-white">{v}</dd></div>)}
              </dl>
              <p className="mt-3 text-xs text-slate-500">{fmtDateTime(e.startTime)} to {fmtDateTime(e.endTime)}{e.negativeMarking ? ` · negative marking ${e.negativeMarking * 100}%` : ''}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Link to={`${root}/exams/${e.id}/questions`} className="btn-ghost btn-sm"><ListPlus className="h-4 w-4" />Questions</Link>
                <button className="btn-ghost btn-sm" onClick={() => toggle(e)}>{e.status === 'published' ? <><EyeOff className="h-4 w-4" />Unpublish</> : <><Rocket className="h-4 w-4" />Publish</>}</button>
                <button className="btn-ghost btn-sm" onClick={() => open(e)}><Pencil className="h-4 w-4" />Edit</button>
                <button className="btn-danger btn-sm" onClick={() => setToDelete(e)}><Trash2 className="h-4 w-4" />Delete</button>
              </div>
            </div>
          ))}
        </div>
      </DataState>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.exam ? 'Edit exam' : 'Create exam'} wide>
        <form onSubmit={save} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Title" error={errors.title}><input className="input" value={form.title} onChange={set('title')} /></Field>
            <Field label="Subject" error={errors.subject}><input className="input" value={form.subject} onChange={set('subject')} /></Field>
          </div>
          <Field label="Description (optional)"><input className="input" value={form.description} onChange={set('description')} /></Field>
          <Field label="Instructions shown before the exam (optional)"><textarea rows={3} className="input" value={form.instructions} onChange={set('instructions')} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Opens at" error={errors.startTime}><input type="datetime-local" className="input" value={form.startTime} onChange={set('startTime')} /></Field>
            <Field label="Closes at" error={errors.endTime} hint="Students must finish before this time"><input type="datetime-local" className="input" value={form.endTime} onChange={set('endTime')} /></Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Duration (minutes)" error={errors.duration}><input type="number" className="input" value={form.duration} onChange={set('duration')} /></Field>
            <Field label="Pass mark (%)" error={errors.passPercentage}><input type="number" className="input" value={form.passPercentage} onChange={set('passPercentage')} /></Field>
            <Field label="Negative marking"><select className="input" value={form.negativeMarking} onChange={set('negativeMarking')}><option value={0}>None</option><option value={0.25}>25% of marks</option><option value={0.33}>33% of marks</option><option value={0.5}>50% of marks</option><option value={1}>100% of marks</option></select></Field>
          </div>
          {user.role === 'admin' && !modal?.exam && (
            <Field label="Assign to teacher (optional)" hint="Leave empty to own this exam yourself"><select className="input" value={form.teacherId} onChange={set('teacherId')}><option value="">Me</option>{(teachers.data?.users || []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
          )}
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-500" checked={!!form.shuffleQuestions} onChange={set('shuffleQuestions')} />Randomize question order</label>
            <label className="flex items-center gap-2"><input type="checkbox" className="accent-brand-500" checked={!!form.shuffleOptions} onChange={set('shuffleOptions')} />Randomize answer options</label>
          </div>
          <p className="text-xs text-slate-500">Total marks are calculated from the marks you assign to each question.</p>
          <div className="flex justify-end gap-3 pt-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}{modal?.exam ? 'Save changes' : 'Create exam'}</button></div>
        </form>
      </Modal>
      <ConfirmModal open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} busy={busy} title="Delete this exam?" text={`"${toDelete?.title}" and all of its questions, attempts and results will be permanently removed.`} confirmLabel="Delete exam" />
    </>
  );
}

/* ------------------------- Questions ------------------------- */
const blankQ = { text: '', options: ['', '', '', ''], correctIndex: 0, marks: 1, explanation: '' };

export function ManageQuestions() {
  const { id } = useParams();
  const { user } = useAuth();
  const root = base(user.role);
  const { data, loading, error, reload } = useFetch(() => get(`${root}/exams/${id}/questions`), [id]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(blankQ);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const questions = data?.questions || [];
  const locked = data?.locked;

  const open = (qn) => { setErrors({}); setForm(qn ? { text: qn.text, options: [...qn.options], correctIndex: qn.correctIndex, marks: qn.marks, explanation: qn.explanation || '' } : { ...blankQ, options: ['', '', '', ''] }); setModal({ q: qn }); };
  const setOpt = (i, v) => setForm({ ...form, options: form.options.map((o, j) => (j === i ? v : o)) });

  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.text.trim().length < 5) er.text = 'Write the question (at least 5 characters)';
    if (form.options.some((o) => !o.trim())) er.options = 'Fill in all four options';
    if (!(Number(form.marks) >= 0.5)) er.marks = 'Marks must be at least 0.5';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const body = { text: form.text, options: form.options, correctIndex: Number(form.correctIndex), marks: Number(form.marks), explanation: form.explanation };
    try {
      if (modal.q) await put(`${root}/questions/${modal.q._id}`, body); else await post(`${root}/questions`, { ...body, examId: id });
      toast.success(modal.q ? 'Question updated' : 'Question added'); setModal(null); reload();
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true);
    try { await del(`${root}/questions/${toDelete._id}`); toast.success('Question deleted'); setToDelete(null); reload(); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <>
      <Link to={`${root}/exams`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white"><ArrowLeft className="h-4 w-4" />Back to exams</Link>
      <PageHeader title={data?.exam?.title || 'Questions'} subtitle={data ? `${questions.length} questions · ${data.exam.totalMarks} total marks` : ''} action={!locked && <button className="btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" />Add question</button>} />
      {locked && <div className="mb-5 flex items-center gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200"><Lock className="h-5 w-5 shrink-0" />Students have attempted this exam, so its questions can no longer be changed.</div>}
      <DataState loading={loading} error={error} onRetry={reload} empty={!questions.length} emptyProps={{ icon: HelpCircle, title: 'No questions yet', text: 'Add multiple-choice questions with four options. An exam needs at least one before it can be published.', action: <button className="btn-primary" onClick={() => open(null)}><Plus className="h-4 w-4" />Add question</button> }}>
        <div className="space-y-4">
          {questions.map((qn, i) => (
            <div key={qn._id} className="glass p-5">
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold text-white"><span className="mr-2 text-brand-300">Q{i + 1}.</span>{qn.text}</p>
                <Badge>{qn.marks} {qn.marks === 1 ? 'mark' : 'marks'}</Badge>
              </div>
              <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                {qn.options.map((o, j) => <li key={j} className={`rounded-lg border px-3 py-2 text-sm ${j === qn.correctIndex ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200' : 'border-white/10 text-slate-300'}`}><b className="mr-2">{'ABCD'[j]}</b>{o}</li>)}
              </ul>
              {!locked && <div className="mt-4 flex gap-2"><button className="btn-ghost btn-sm" onClick={() => open(qn)}><Pencil className="h-4 w-4" />Edit</button><button className="btn-danger btn-sm" onClick={() => setToDelete(qn)}><Trash2 className="h-4 w-4" />Delete</button></div>}
            </div>
          ))}
        </div>
      </DataState>
      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.q ? 'Edit question' : 'Add question'} wide>
        <form onSubmit={save} noValidate className="space-y-4">
          <Field label="Question" error={errors.text}><textarea rows={3} className="input" value={form.text} onChange={(e) => setForm({ ...form, text: e.target.value })} /></Field>
          <Field label="Options (select the correct one)" error={errors.options}>
            <div className="space-y-2">{form.options.map((o, i) => (
              <label key={i} className="flex items-center gap-3"><input type="radio" name="correct" className="h-4 w-4 accent-emerald-500" checked={Number(form.correctIndex) === i} onChange={() => setForm({ ...form, correctIndex: i })} aria-label={`Option ${'ABCD'[i]} is correct`} /><input className="input" placeholder={`Option ${'ABCD'[i]}`} value={o} onChange={(e) => setOpt(i, e.target.value)} /></label>
            ))}</div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Marks" error={errors.marks}><input type="number" step="0.5" className="input" value={form.marks} onChange={(e) => setForm({ ...form, marks: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Explanation (shown after submission)"><input className="input" value={form.explanation} onChange={(e) => setForm({ ...form, explanation: e.target.value })} /></Field></div>
          </div>
          <div className="flex justify-end gap-3 pt-2"><button type="button" className="btn-ghost" onClick={() => setModal(null)}>Cancel</button><button className="btn-primary" disabled={busy}>{busy && <Spinner className="h-4 w-4" />}Save question</button></div>
        </form>
      </Modal>
      <ConfirmModal open={!!toDelete} onClose={() => setToDelete(null)} onConfirm={remove} busy={busy} title="Delete this question?" text="This cannot be undone." confirmLabel="Delete question" />
    </>
  );
}

/* ------------------------- Results table (teacher submissions + admin results) ------------------------- */
export function ResultsTable({ title, subtitle, endpoint }) {
  const [q, setQ] = useState('');
  const [examId, setExamId] = useState('');
  const [outcome, setOutcome] = useState('');
  const { data, loading, error, reload } = useFetch(() => get(endpoint, { examId: examId || undefined }), [examId]);
  const { user } = useAuth();
  const exams = useFetch(() => get(`/${user.role}/exams`), []);
  const rows = useMemo(() => (data?.results || []).filter((r) => (!outcome || (outcome === 'pass') === r.passed) && (!q || `${r.student?.name} ${r.student?.email} ${r.student?.rollNumber || ''}`.toLowerCase().includes(q.toLowerCase()))), [data, q, outcome]);

  const download = () => exportCsv('exampro-results.csv', [['Student', 'Email', 'Roll', 'Exam', 'Score', 'Total', 'Percent', 'Result', 'Submitted'], ...rows.map((r) => [r.student?.name, r.student?.email, r.student?.rollNumber, r.exam?.title, r.score, r.totalMarks, r.percentage, r.passed ? 'Pass' : 'Fail', new Date(r.submittedAt).toLocaleString()])]);
  return (
    <>
      <PageHeader title={title} subtitle={subtitle} action={<button className="btn-ghost" onClick={download} disabled={!rows.length}><Download className="h-4 w-4" />Export CSV</button>} />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-slate-500" /><input className="input pl-9" placeholder="Search student name, email or roll" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search results" /></div>
        <select className="input w-auto" value={examId} onChange={(e) => setExamId(e.target.value)} aria-label="Filter by exam"><option value="">All exams</option>{(exams.data?.exams || []).map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}</select>
        <select className="input w-auto" value={outcome} onChange={(e) => setOutcome(e.target.value)} aria-label="Filter by outcome"><option value="">Pass and fail</option><option value="pass">Passed</option><option value="fail">Failed</option></select>
      </div>
      <div className="glass overflow-x-auto">
        <DataState loading={loading} error={error} onRetry={reload} empty={!rows.length} emptyProps={{ icon: FileText, title: 'No results found', text: 'Results appear here once students submit their exams.' }}>
          <table className="w-full min-w-[720px]">
            <thead className="border-b border-white/10"><tr>{['Student', 'Exam', 'Score', 'Percent', 'Time taken', 'Outcome', 'Submitted'].map((h) => <th key={h} className="th">{h}</th>)}</tr></thead>
            <tbody className="divide-y divide-white/5">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-white/[0.03]">
                  <td className="td"><p className="font-medium text-white">{r.student?.name}</p><p className="text-xs text-slate-500">{r.student?.rollNumber || r.student?.email}</p></td>
                  <td className="td">{r.exam?.title}</td>
                  <td className="td">{r.score}/{r.totalMarks}</td>
                  <td className="td font-semibold text-white">{r.percentage}%</td>
                  <td className="td">{fmtSeconds(r.timeTakenSeconds)}</td>
                  <td className="td"><Badge tone={r.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}>{r.passed ? 'Passed' : 'Failed'}</Badge></td>
                  <td className="td text-slate-400">{fmtDateTime(r.submittedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataState>
      </div>
    </>
  );
}
