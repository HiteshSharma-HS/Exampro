import { Link } from 'react-router-dom';
import { Mail, Phone, MapPin, Github, Twitter, Linkedin, Youtube } from 'lucide-react';
import Logo from './Logo';

const social = [
  { icon: Github, href: 'https://github.com', label: 'GitHub' },
  { icon: Twitter, href: 'https://twitter.com', label: 'Twitter' },
  { icon: Linkedin, href: 'https://linkedin.com', label: 'LinkedIn' },
  { icon: Youtube, href: 'https://youtube.com', label: 'YouTube' },
];

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-navy-900/60">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-slate-400">ExamPro helps institutions run secure online exams with automatic evaluation, instant results and clear analytics.</p>
          <div className="mt-5 flex gap-2">
            {social.map(({ icon: Icon, href, label }) => (
              <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 text-slate-400 transition hover:border-brand-400 hover:text-white"><Icon className="h-4 w-4" /></a>
            ))}
          </div>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold">Quick links</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li><Link className="hover:text-white" to="/about">About</Link></li>
            <li><Link className="hover:text-white" to={{ pathname: '/', hash: '#features' }}>Features</Link></li>
            <li><Link className="hover:text-white" to={{ pathname: '/', hash: '#how-it-works' }}>How it works</Link></li>
            <li><Link className="hover:text-white" to="/contact">Contact</Link></li>
            <li><Link className="hover:text-white" to="/login">Login</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-4 text-sm font-bold">Contact</h4>
          <ul className="space-y-2.5 text-sm text-slate-400">
            <li className="flex gap-2"><Mail className="mt-0.5 h-4 w-4 shrink-0" /> support@exampro.example</li>
            <li className="flex gap-2"><Phone className="mt-0.5 h-4 w-4 shrink-0" /> +91 00000 00000</li>
            <li className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> Your campus address here</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:px-6">
          <p>&copy; {new Date().getFullYear()} ExamPro. All rights reserved.</p>
          <div className="flex gap-5"><Link className="hover:text-white" to="/privacy">Privacy Policy</Link><Link className="hover:text-white" to="/terms">Terms and Conditions</Link></div>
        </div>
      </div>
    </footer>
  );
}
