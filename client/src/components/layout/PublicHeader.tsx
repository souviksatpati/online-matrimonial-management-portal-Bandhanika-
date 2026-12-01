import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { useLanguage } from '../../i18n/LanguageContext.js';
import { BRAND } from '../../content/brand.js';
import logoImg from '../../assets/brand/logo.png';
import { Menu, X, Globe, Shield, KeyRound, LayoutDashboard } from 'lucide-react';

export const PublicHeader: React.FC = () => {
  const { user } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  const navLinks = [
    { label: 'How It Works', path: '/how-it-works' },
    { label: t.common.plans, path: '/plans' },
    { label: 'Stories', path: '/success-stories' },
    { label: 'About', path: '/about' },
    { label: t.common.safety, path: '/safety' },
    { label: 'FAQ', path: '/faq' },
    { label: 'Contact', path: '/contact' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-rose-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group focus:outline-none focus:ring-2 focus:ring-rose-500 rounded-lg p-1">
          <img src={logoImg} alt={BRAND.name} className="h-11 sm:h-13 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]" />
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden lg:flex items-center space-x-1 xl:space-x-2">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.path;
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`px-3 py-2 rounded-lg text-sm font-semibold transition ${
                  isActive ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Action & Language Switcher */}
        <div className="flex items-center gap-2.5 sm:gap-4">
          {/* Language Switcher */}
          <div className="relative inline-flex items-center bg-slate-100/90 rounded-lg p-1 text-xs font-medium">
            <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1" />
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="bg-transparent border-none text-xs font-semibold text-slate-700 cursor-pointer focus:outline-none pr-1"
              aria-label="Select Language"
            >
              <option value="en">EN</option>
              <option value="hi">हिन्दी</option>
              <option value="bn">বাংলা</option>
            </select>
          </div>

          {/* User Sign In / Dashboard */}
          {user ? (
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition focus:outline-none focus:ring-2 focus:ring-rose-500"
            >
              <LayoutDashboard className="w-4 h-4 text-white" />
              <span>{t.common.dashboard}</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:text-rose-700 hover:bg-rose-50/60 rounded-xl transition"
              >
                <KeyRound className="w-4 h-4" />
                <span>{t.common.signIn}</span>
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition focus:outline-none focus:ring-2 focus:ring-rose-500"
              >
                <span>{t.common.register}</span>
              </Link>
            </div>
          )}

          {/* Mobile Menu Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-rose-500"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-2 shadow-xl animate-in slide-in-from-top-2 duration-150">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className="block px-3 py-2.5 rounded-lg text-sm font-semibold text-slate-700 hover:text-rose-700 hover:bg-rose-50 transition"
            >
              {link.label}
            </Link>
          ))}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">
            {!user ? (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 transition"
              >
                {t.common.signIn}
              </Link>
            ) : null}
            <Link
              to="/safety"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-center gap-2 py-2 text-xs text-rose-600 font-semibold"
            >
              <Shield className="w-4 h-4" />
              <span>Trust & Safety Principles</span>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
