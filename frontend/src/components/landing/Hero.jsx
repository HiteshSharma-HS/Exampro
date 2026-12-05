import { Link } from 'react-router-dom';
import { ArrowRight, Timer, CheckCircle2, ShieldCheck, TrendingUp } from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area } from 'recharts';

const spark = [28, 42, 38, 55, 61, 58, 74, 82].map((v, i) => ({ i, v }));

export default function Hero() {
  return (
    <section className="relative overflow-hidden pt-28 sm:pt-36">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="absolute right-0 top-10 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="absolute inset-0 opacity-[0.07]" style={{ backgroundImage: 'linear-gradient(#fff 1px,transparent 1px),linear-gradient(90deg,#fff 1px,transparent 1px)', backgroundSize: '56px 56px', maskImage: 'radial-gradient(ellipse at 50% 30%,#000 30%,transparent 75%)', WebkitMaskImage: 'radial-gradient(ellipse at 50% 30%,#000 30%,transparent 75%)' }} />
      </div>

      <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 pb-24 sm:px-6 lg:grid-cols-[1.05fr_1fr]">
        <div className="animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-slate-300">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Scores are calculated on the server, never in the browser
          </span>
          <h1 className="mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            Smarter Exams. Better Results. <span className="bg-gradient-to-r from-brand-400 to-violet-400 bg-clip-text text-transparent">Brighter Futures.</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-400">Experience a smarter way to conduct online examinations with secure assessments, real-time performance tracking, and intelligent analytics.</p>
          <div className="mt-9 flex flex-wrap gap-4">
            <Link to="/register" className="btn-primary px-7 py-3.5 text-base">Get Started Free <ArrowRight className="h-4 w-4" /></Link>
            <Link to={{ pathname: '/', hash: '#features' }} className="btn-ghost px-7 py-3.5 text-base">Explore Features</Link>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-lg lg:max-w-none" style={{ animationDelay: '.15s' }}>
          <div className="glass animate-rise p-5 sm:p-6" style={{ animationDelay: '.15s' }}>
            <div className="mb-4 flex items-center justify-between">
              <div><p className="text-xs text-slate-500">Sample preview</p><h3 className="text-base font-bold">Data Structures: Mid-term</h3></div>
              <span className="badge bg-emerald-500/15 text-emerald-300">Live</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {[['Answered', '24/30'], ['Marked', '3'], ['Time left', '18:42']].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-white/10 bg-white/5 p-3"><p className="text-[11px] text-slate-500">{k}</p><p className="font-display text-lg font-bold text-white">{v}</p></div>
              ))}
            </div>
            <div className="mt-4 h-28 rounded-xl border border-white/10 bg-white/[0.03] p-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={spark}><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.6} /><stop offset="100%" stopColor="#8b5cf6" stopOpacity={0} /></linearGradient></defs><Area type="monotone" dataKey="v" stroke="#a78bfa" strokeWidth={2.5} fill="url(#hg)" /></AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 grid grid-cols-6 gap-2">
              {Array.from({ length: 12 }, (_, i) => <div key={i} className={`grid h-8 place-items-center rounded-lg text-xs font-semibold ${i < 8 ? 'bg-emerald-500/20 text-emerald-300' : i === 8 ? 'bg-brand-500 text-white' : i === 9 ? 'bg-amber-500/20 text-amber-300' : 'bg-white/5 text-slate-500'}`}>{i + 1}</div>)}
            </div>
          </div>
          <div className="glass absolute -left-4 -top-6 hidden animate-float items-center gap-3 p-3 sm:flex"><span className="grid h-9 w-9 place-items-center rounded-lg bg-amber-500/20 text-amber-300"><Timer className="h-5 w-5" /></span><div><p className="text-[11px] text-slate-500">Server timer</p><p className="text-sm font-bold text-white">Auto-submit on time</p></div></div>
          <div className="glass absolute -right-3 top-1/3 hidden animate-float items-center gap-3 p-3 sm:flex" style={{ animationDelay: '1.5s' }}><span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-500/20 text-emerald-300"><CheckCircle2 className="h-5 w-5" /></span><div><p className="text-[11px] text-slate-500">Sample result</p><p className="text-sm font-bold text-white">42 / 50 marks</p></div></div>
          <div className="glass absolute -bottom-6 left-8 hidden animate-float items-center gap-3 p-3 sm:flex" style={{ animationDelay: '3s' }}><span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-500/20 text-violet-300"><TrendingUp className="h-5 w-5" /></span><div><p className="text-[11px] text-slate-500">Sample trend</p><p className="text-sm font-bold text-white">+18% this month</p></div></div>
        </div>
      </div>
    </section>
  );
}
