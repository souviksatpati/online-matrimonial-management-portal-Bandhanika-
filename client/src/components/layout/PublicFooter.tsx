import React from 'react';
import { Link } from 'react-router-dom';
import { BRAND } from '../../content/brand.js';
import { useLanguage } from '../../i18n/LanguageContext.js';
import logoImg from '../../assets/brand/logo.png';
import { ShieldCheck, Lock, Globe } from 'lucide-react';

export const PublicFooter: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link
              to="/"
              className="inline-block bg-white rounded-xl p-2 shadow-sm cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2"
              aria-label="Bandhanika, go to home page"
            >
              <img src={logoImg} alt="Bandhanika, go to home page" className="h-10 w-auto object-contain" />
            </Link>
            <p className="text-sm text-slate-400 font-serif italic">{BRAND.tagline}</p>
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              An India-focused, privacy-first matrimonial portal where direct applicants discover life partners with mutual respect, verifiable trust, and zero broker noise.
            </p>
            <div className="flex items-center gap-3 pt-2 text-xs text-slate-400">
              <div className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-rose-400" />
                <span>DPDP Act Principles</span>
              </div>
              <span>•</span>
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Contact-Verified</span>
              </div>
            </div>
          </div>

          {/* Column 1: Company */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100">About & Plans</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/about" className="hover:text-white transition">About Bandhanika</Link>
              </li>
              <li>
                <Link to="/how-it-works" className="hover:text-white transition">How It Works</Link>
              </li>
              <li>
                <Link to="/plans" className="hover:text-white transition">Transparent Memberships</Link>
              </li>
              <li>
                <Link to="/success-stories" className="hover:text-white transition">Consented Stories</Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Trust & Safety */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100">Trust & Safety</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/safety" className="hover:text-white transition">Safety Center & Rules</Link>
              </li>
              <li>
                <Link to="/grievance" className="hover:text-white transition">Grievance Officer (DPDP)</Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white transition">Frequently Asked Questions</Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white transition">Submit Support Ticket</Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Legal & Language */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-100">Legal Policies</h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <Link to="/privacy" className="hover:text-white transition">Privacy Policy</Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white transition">Terms of Service</Link>
              </li>
              <li>
                <span className="text-[11px] text-amber-400/90 bg-amber-950/60 border border-amber-800/60 px-2 py-0.5 rounded inline-block mt-1">
                  Draft policies (lawyer review)
                </span>
              </li>
            </ul>

            <div className="pt-3">
              <label className="block text-xs font-semibold text-slate-400 mb-1 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5" /> Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as any)}
                className="bg-slate-800 border border-slate-700 text-xs text-slate-200 rounded px-2.5 py-1.5 focus:outline-none focus:ring-1 focus:ring-rose-500"
              >
                <option value="en">English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="bn">বাংলা (Bengali)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bottom Sub-footer */}
        <div className="mt-12 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2026 Bandhanika. All rights reserved. India-focused matrimonial portal.</p>
          <p className="text-center sm:text-right">
            Zero brokerage • Anti-dowry policy enforced • Reciprocal matching
          </p>
        </div>
      </div>
    </footer>
  );
};
