import { ResponsiveContainer, BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts';

export const COLORS = ['#3b82f6', '#8b5cf6', '#22c55e', '#f59e0b', '#ef4444', '#06b6d4'];
const axis = { stroke: '#64748b', fontSize: 12, tickLine: false, axisLine: false };
const tip = { contentStyle: { background: '#0a1128', border: '1px solid rgba(255,255,255,.12)', borderRadius: 12, color: '#e2e8f0', fontSize: 12 }, cursor: { fill: 'rgba(255,255,255,.04)' } };

export const ChartCard = ({ title, subtitle, children, height = 260, empty }) => (
  <div className="glass p-5">
    <h3 className="text-base font-bold">{title}</h3>
    {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
    <div className="mt-4" style={{ height }}>
      {empty ? <div className="grid h-full place-items-center text-sm text-slate-500">No data yet</div> : <ResponsiveContainer width="100%" height="100%">{children}</ResponsiveContainer>}
    </div>
  </div>
);

export const Bars = ({ data, x, keys, colors = COLORS }) => (
  <BarChart data={data}>
    <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
    <XAxis dataKey={x} {...axis} /><YAxis allowDecimals={false} {...axis} width={32} />
    <Tooltip {...tip} />
    {keys.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
    {keys.map((k, i) => <Bar key={k.key} dataKey={k.key} name={k.name} fill={colors[i]} radius={[6, 6, 0, 0]} />)}
  </BarChart>
);

export const Lines = ({ data, x, y, name = 'Score' }) => (
  <AreaChart data={data}>
    <defs><linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} /><stop offset="100%" stopColor="#6366f1" stopOpacity={0} /></linearGradient></defs>
    <CartesianGrid stroke="rgba(255,255,255,.06)" vertical={false} />
    <XAxis dataKey={x} {...axis} /><YAxis domain={[0, 100]} {...axis} width={32} />
    <Tooltip {...tip} />
    <Area type="monotone" dataKey={y} name={name} stroke="#818cf8" strokeWidth={2.5} fill="url(#areaFill)" />
  </AreaChart>
);

export const Donut = ({ data, colors = ['#22c55e', '#ef4444'] }) => (
  <PieChart>
    <Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3} stroke="none">
      {data.map((d, i) => <Cell key={d.name} fill={colors[i % colors.length]} />)}
    </Pie>
    <Tooltip {...tip} /><Legend wrapperStyle={{ fontSize: 12 }} />
  </PieChart>
);
export { LineChart, Line };
