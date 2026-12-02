import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { BRAND } from '../../content/brand.js';
import { HERO_COPY } from '../../content/hero.js';
import {
  ShieldCheck,
  Lock,
  Sparkles,
  CheckCircle2,
  KeyRound,
  LayoutDashboard,
  ArrowRight,
} from 'lucide-react';
import compositeHeroImg from '../../assets/header-hero-composite.png';
import floralBackdropImg from '../../assets/header-floral-backdrop.png';
import cleanForegroundImg from '../../assets/header-clean-foreground.png';
import logoImg from '../../assets/brand/logo.png';
import { useSeoMeta } from '../../utils/useSeoMeta.js';

export const LandingPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const isSignedIn = !!user || searchParams.get('preview') === 'signed_in';

  useSeoMeta({
    title: HERO_COPY.seoTitle,
    description: HERO_COPY.seoDescription,
    noIndex: false,
  });

  return (
    <div className="relative min-h-svh lg:h-svh lg:overflow-hidden w-full overflow-x-hidden flex flex-col justify-between bg-[#2b0612]">
      {/* ─── Background Photo Layers ───── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
        <img
          src={floralBackdropImg}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-left"
        />

        {/* Desktop (lg+): Couple anchored cleanly on right 66% with both faces visible */}
        <img
          src={cleanForegroundImg}
          alt=""
          fetchPriority="high"
          className="hidden lg:block absolute right-0 top-0 h-full w-[66%] object-cover object-[68%_16%]"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 16%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 16%, black 100%)',
          }}
        />

        {/* Mobile (<lg): Composite hero focused on the couple in the top area */}
        <img
          src={compositeHeroImg}
          alt=""
          className="lg:hidden absolute inset-0 h-full w-full object-cover object-[78%_8%]"
        />
      </div>

      {/* ─── Smooth Warm Gradient Scrim under Left Text Column ────── */}
      <div
        className="hidden lg:block absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(to right, rgba(43, 6, 18, 0.94) 0%, rgba(43, 6, 18, 0.84) 36%, rgba(43, 6, 18, 0.52) 45%, rgba(43, 6, 18, 0) 56%)',
        }}
        aria-hidden="true"
      />
      <div
        className="lg:hidden absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(43, 6, 18, 0.95) 0%, rgba(43, 6, 18, 0.86) 54%, rgba(43, 6, 18, 0.35) 68%, rgba(43, 6, 18, 0) 80%)',
        }}
        aria-hidden="true"
      />

      {/* ─── Top Header: Brand Logo + Sign In / Dashboard Link ── */}
      <header className="relative z-20 shrink-0 w-full px-5 sm:px-8 lg:px-12 xl:px-16 pt-3 sm:pt-4 flex items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center cursor-pointer bg-white/95 hover:bg-white rounded-xl px-2.5 py-1.5 shadow-md border border-white/70 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 shrink-0"
          aria-label="Bandhanika, go to home page"
        >
          <img
            src={logoImg}
            alt="Bandhanika, go to home page"
            className="h-8 sm:h-10 w-auto object-contain"
            width={96}
            height={40}
          />
        </Link>

        {isSignedIn ? (
          <Link
            to="/dashboard"
            id="header-action-btn"
            className="inline-flex items-center justify-center shrink-0 min-h-[40px] px-4 py-2 rounded-xl font-bold text-xs sm:text-sm text-rose-700 bg-white hover:bg-rose-50 shadow-md border border-white focus:outline-none focus:ring-2 focus:ring-rose-400 transition"
          >
            <LayoutDashboard className="w-4 h-4 mr-1.5 text-rose-600" />
            <span>Go to Dashboard</span>
          </Link>
        ) : (
          <Link
            to="/login"
            id="header-action-btn"
            className="inline-flex items-center justify-center shrink-0 min-h-[40px] px-4 py-2 rounded-xl font-bold text-xs sm:text-sm text-rose-700 bg-white hover:bg-rose-50 shadow-md border border-white focus:outline-none focus:ring-2 focus:ring-rose-400 transition"
          >
            <KeyRound className="w-4 h-4 mr-1.5 text-rose-600" />
            <span>Sign In</span>
          </Link>
        )}
      </header>

      {/* ─── Hero Content Column (~39% width on Desktop, fits inside 100svh) ─── */}
      <main className="relative z-20 flex-1 flex items-center w-full px-5 sm:px-8 lg:px-12 xl:px-16 py-2 pt-[30vh] lg:pt-0">
        <div className="w-full lg:w-[39vw] lg:max-w-[660px] text-left flex flex-col gap-5 sm:gap-6 hero-fade-up">
          {/* Compact Badge */}
          <div className="inline-flex self-start items-center gap-2 px-3 py-1 rounded-full bg-rose-500/25 border border-rose-300/40 text-rose-100 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-rose-300 shrink-0" />
            <span>{HERO_COPY.badge}</span>
          </div>

          {/* Headline (2 lines on desktop, refined serif) */}
          <h1
            style={{
              fontFamily: "'Playfair Display', Georgia, serif",
              fontSize: 'clamp(2.25rem, 4.2vw, 4rem)',
              lineHeight: 1.1,
              fontWeight: 700,
              letterSpacing: '-0.02em',
              color: '#FFF8EE',
              textShadow: '0 2px 18px rgba(40, 0, 10, 0.45)',
            }}
          >
            <span className="block">{HERO_COPY.headlineLine1}</span>
            <span
              className="block bg-gradient-to-r from-[#FFE08A] to-[#E9A93B] bg-clip-text text-transparent"
              style={{
                filter: 'drop-shadow(0 2px 18px rgba(40, 0, 10, 0.45))',
              }}
            >
              {HERO_COPY.headlineLine2}
            </span>
          </h1>

          {/* Hero Paragraph */}
          <p
            style={{
              fontSize: 'clamp(1rem, 1.35vw, 1.2rem)',
              lineHeight: 1.65,
              maxWidth: '34rem',
              textShadow: '0 1px 10px rgba(40, 0, 10, 0.45)',
            }}
          >
            <span className="font-semibold text-[1.06em]" style={{ color: '#FFF8EE' }}>
              {HERO_COPY.paragraphLead}
            </span>{' '}
            <span className="font-normal" style={{ color: 'rgba(255, 248, 238, 0.88)' }}>
              {HERO_COPY.paragraphBody}
            </span>
          </p>

          {/* Primary CTA Button */}
          <div className="pt-1">
            {isSignedIn ? (
              <Link
                to="/dashboard"
                id="hero-primary-btn"
                className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white font-bold text-base shadow-xl border border-rose-400/30 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#2b0612]"
              >
                <LayoutDashboard className="w-5 h-5" />
                <span>Go to Dashboard</span>
              </Link>
            ) : (
              <Link
                to="/login"
                id="hero-primary-btn"
                className="inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white font-bold text-base shadow-xl border border-rose-400/30 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#2b0612]"
              >
                <span>Sign in / Sign up with Google</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
            )}
          </div>

          {/* Trust Row (D6 Earned Claims) */}
          <div className="flex flex-wrap items-center gap-y-1.5 gap-x-4 text-xs text-white/95 font-semibold [text-shadow:_0_1px_4px_rgba(0,0,0,0.75)]">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>Contact-verified profiles</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-rose-300 shrink-0" />
              <span>Built with DPDP Act privacy principles</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-rose-300 shrink-0" />
              <span>Report and block tools built in</span>
            </div>
          </div>
        </div>
      </main>

      {/* ─── Compact Bottom Footer ────────── */}
      <footer className="relative z-20 shrink-0 w-full px-5 sm:px-8 lg:px-12 xl:px-16 pb-3 pt-1 text-xs text-white/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-white/85 [text-shadow:_0_1px_4px_rgba(0,0,0,0.8)]">
          <Link to="/how-it-works" className="hover:text-white underline underline-offset-4">
            How It Works
          </Link>
          <Link to="/plans" className="hover:text-white underline underline-offset-4">
            Plans
          </Link>
          <Link to="/about" className="hover:text-white underline underline-offset-4">
            About
          </Link>
          <Link to="/safety" className="hover:text-white underline underline-offset-4">
            Safety
          </Link>
          <Link to="/privacy" className="hover:text-white underline underline-offset-4">
            Privacy
          </Link>
          <Link to="/terms" className="hover:text-white underline underline-offset-4">
            Terms
          </Link>
          <Link to="/contact" className="hover:text-white underline underline-offset-4">
            Contact
          </Link>
        </div>
        <p className="[text-shadow:_0_1px_4px_rgba(0,0,0,0.8)] font-medium">
          {BRAND.legalCopyright}
        </p>
      </footer>
    </div>
  );
};
