import { Link } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';

export default function Logo({ to = '/', className = '' }) {
  return (
    <Link to={to} className={`flex items-center gap-2.5 ${className}`} aria-label="ExamPro home">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-500 shadow-glow"><GraduationCap className="h-5 w-5 text-white" /></span>
      <span className="font-display text-xl font-extrabold tracking-tight text-white">ExamPro</span>
    </Link>
  );
}
