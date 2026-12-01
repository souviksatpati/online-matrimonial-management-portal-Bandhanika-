import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { BRAND } from '../../content/brand.js';
import {
  Compass,
  ShieldCheck,
  Lock,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  KeyRound,
  LayoutDashboard,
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
    title: 'Applicant-Only & Privacy-First Matrimony for India',
    description: 'Find your life partner with direct dignity. No brokers, no public phone number leaks. Connect directly with verified matrimonial applicants across India.',
    noIndex: false,
  });

  return (
    <div className="relative min-h-screen min-h-svh w-full overflow-x-hidden flex flex-col justify-between bg-[#1f030a]">
      {/* ─── Background Photo Layers (Edge to Edge, Zero Solid Black) ───── */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none">
        {/*
          1. Base Layer: Soft, bright, out-of-focus floral extension (no text, bright warm bokeh)
        */}
        <img
          src={floralBackdropImg}
          alt=""
          fetchPriority="high"
          className="absolute inset-0 h-full w-full object-cover object-left"
        />

        {/*
          2. Foreground Layer (Desktop lg+): Clean cropped couple anchored to the right,
             with left 18% feathered to transparent with mask-image for a seamless transition.
        */}
        <img
          src={cleanForegroundImg}
          alt=""
          fetchPriority="high"
          className="hidden lg:block absolute right-0 top-0 h-full w-[65%] min-w-[720px] object-cover object-left"
          style={{
            maskImage: 'linear-gradient(to right, transparent 0%, black 18%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 18%, black 100%)',
          }}
        />

        {/*
          3. Mobile Layer (<lg): Composite hero focused on the couple in the top half
             so bride and groom faces remain bright, clear, and fully visible.
        */}
        <img
          src={compositeHeroImg}
          alt=""
          className="lg:hidden absolute inset-0 h-full w-full object-cover object-[80%_6%]"
        />
      </div>

      {/* ─── Light, Warm Semi-Transparent Scrim (Under 50% Opacity) ────── */}
      {/*
        Desktop (lg+): left-to-right gradient from rgba(55,5,20,0.48) to transparent by ~54% width.
        Couple and faces (54-100%) have ZERO tint or overlay and stay 100% natural and bright.
        Mobile (<lg): bottom-to-top gradient from rgba(45,5,18,0.85) in the lower half fading to
        transparent at 68%, leaving faces in the top half clear.
      */}
      <div
        className="absolute inset-0 z-10 pointer-events-none bg-gradient-to-t from-[rgba(45,5,18,0.85)] via-[rgba(45,5,18,0.55)] via-[50%] to-transparent to-[68%] lg:bg-gradient-to-r lg:from-[rgba(55,5,20,0.48)] lg:via-[rgba(55,5,20,0.30)] lg:via-[38%] lg:to-transparent lg:to-[54%]"
        aria-hidden="true"
      />

      {/* ─── Top Header: Brand Logo Card + Clear High-Contrast Action Button ── */}
      <header className="relative z-20 w-full px-6 sm:px-10 lg:px-16 xl:px-20 pt-4 sm:pt-7 flex items-center justify-between gap-3 sm:gap-4">
        {/* Logo enclosed in rounded ivory/white card */}
        <Link
          to="/"
          className="inline-flex items-center bg-white/95 hover:bg-white backdrop-blur-md rounded-2xl px-2.5 py-1.5 sm:px-4 sm:py-2 shadow-lg shadow-black/25 border border-white/60 transition-transform duration-200 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-rose-400 shrink-0"
          aria-label={BRAND.name}
        >
          <img
            src={logoImg}
            alt={BRAND.name}
            className="h-10 sm:h-14 w-auto object-contain"
            width={112}
            height={56}
          />
        </Link>

        {/* High-Contrast Sign In / Dashboard Button (WCAG AA Compliant, min 44px) */}
        <Link
          to={isSignedIn ? '/dashboard' : '/login'}
          id="header-action-btn"
          className="inline-flex items-center justify-center shrink-0 min-h-[48px] px-5 sm:px-6 py-2.5 rounded-xl font-bold text-xs sm:text-base text-rose-700 bg-white hover:bg-rose-50 active:bg-rose-100 shadow-md shadow-black/30 border border-white focus:outline-none focus:ring-4 focus:ring-rose-500/50 transition-all duration-200"
        >
          {isSignedIn ? (
            <>
              <LayoutDashboard className="w-4 h-4 mr-2 text-rose-600" />
              <span>Dashboard</span>
            </>
          ) : (
            <>
              <KeyRound className="w-4 h-4 mr-2 text-rose-600" />
              <span>Sign In</span>
            </>
          )}
        </Link>
      </header>

      {/* ─── Hero Content Column (Aligned with Logo, Max ~44% on Desktop) ─── */}
      <main className="relative z-20 w-full px-6 sm:px-10 lg:px-16 xl:px-20 py-8 sm:py-12 my-auto pt-[36vh] lg:pt-8">
        <div className="w-full lg:max-w-[44vw] xl:max-w-[560px] 2xl:max-w-[580px] space-y-5 sm:space-y-6 text-left">
          {/* Tagline Badge (15-16px, semi-bold) */}
          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-rose-500/25 border border-rose-300/40 text-rose-100 text-[15px] font-semibold backdrop-blur-md shadow-md [text-shadow:_0_1px_4px_rgba(0,0,0,0.6)]">
            <Sparkles className="w-4 h-4 text-rose-300 shrink-0" />
            <span>Applicant-Only &middot; Privacy-First Matrimony for India</span>
          </div>

          {/* Main Headline (clamp(2.75rem, 5vw, 4.75rem), weight 800, line-height 1.05) */}
          <h1
            style={{
              fontSize: 'clamp(2.75rem, 5vw, 4.75rem)',
              lineHeight: 1.05,
              fontWeight: 800,
            }}
            className="text-white tracking-tight [text-shadow:_0_2px_12px_rgba(0,0,0,0.85),_0_4px_24px_rgba(0,0,0,0.6)]"
          >
            Find Your Life Partner with{' '}
            <span className="text-[#FFC76B] underline decoration-wavy decoration-rose-400 underline-offset-8 decoration-2 inline-block">
              Direct Dignity
            </span>
          </h1>

          {/* Subtext description (clamp(1.125rem, 1.6vw, 1.4rem), line-height 1.6) */}
          <p
            style={{
              fontSize: 'clamp(1.125rem, 1.6vw, 1.4rem)',
              lineHeight: 1.6,
            }}
            className="text-white/95 font-normal [text-shadow:_0_1px_8px_rgba(0,0,0,0.8)]"
          >
            No third-party brokers, no hidden agents, no public phone number leaks. Connect directly
            with serious, verified matrimonial applicants across India under complete privacy and
            mutual consent.
          </p>

          {/* Working Action Buttons (Min height 56px, text 17-18px bold, wide padding) */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
            <Link
              to="/register"
              id="explore-register-btn"
              className="min-h-[56px] px-8 py-3.5 bg-[#C81E3D] hover:bg-[#b01633] active:bg-[#991129] text-white text-[17px] sm:text-[18px] font-bold rounded-2xl shadow-xl shadow-rose-950/60 hover:shadow-2xl hover:shadow-rose-700/40 transition duration-200 flex items-center justify-center gap-3 group focus:outline-none focus:ring-4 focus:ring-rose-500/50 [text-shadow:_0_1px_3px_rgba(0,0,0,0.5)]"
            >
              <Compass className="w-5 h-5 group-hover:rotate-45 transition-transform duration-300" />
              <span>Explore &amp; Register Free</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              to={isSignedIn ? '/dashboard' : '/login'}
              id="applicant-signin-btn"
              className="min-h-[56px] px-8 py-3.5 bg-white/15 hover:bg-white/25 active:bg-white/30 text-white text-[17px] sm:text-[18px] font-bold rounded-2xl backdrop-blur-md border-2 border-white/90 shadow-lg shadow-black/30 transition duration-200 flex items-center justify-center gap-2.5 focus:outline-none focus:ring-4 focus:ring-white/50 [text-shadow:_0_1px_4px_rgba(0,0,0,0.7)]"
            >
              {isSignedIn ? (
                <>
                  <LayoutDashboard className="w-5 h-5 text-rose-300" />
                  <span>Go to Dashboard</span>
                </>
              ) : (
                <>
                  <KeyRound className="w-5 h-5 text-rose-300" />
                  <span>Applicant Sign In</span>
                </>
              )}
            </Link>
          </div>

          {/* Trust Row (Verifiable claims per AGENTS.md D6, 15-16px, semi-bold, 20px icons) */}
          <div className="pt-3 flex flex-wrap items-center gap-y-3 gap-x-6 text-[15px] text-white/95 font-semibold">
            <div className="flex items-center gap-2.5 [text-shadow:_0_1px_6px_rgba(0,0,0,0.8)]">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              <span>Contact-verified profiles</span>
            </div>
            <div className="flex items-center gap-2.5 [text-shadow:_0_1px_6px_rgba(0,0,0,0.8)]">
              <Lock className="w-5 h-5 text-rose-300 shrink-0" />
              <span>Built with DPDP Act privacy principles</span>
            </div>
            <div className="flex items-center gap-2.5 [text-shadow:_0_1px_6px_rgba(0,0,0,0.8)]">
              <ShieldCheck className="w-5 h-5 text-rose-300 shrink-0" />
              <span>Report and block tools built in</span>
            </div>
          </div>
        </div>
      </main>

      {/* ─── Bottom Footer (14-15px, readable with text-shadow) ────────── */}
      <footer className="relative z-20 w-full px-6 sm:px-10 lg:px-16 xl:px-20 pb-5 text-[14px] text-white/90 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/80 [text-shadow:_0_1px_4px_rgba(0,0,0,0.8)]">
          <Link to="/how-it-works" className="hover:text-white underline underline-offset-4">How It Works</Link>
          <Link to="/plans" className="hover:text-white underline underline-offset-4">Plans</Link>
          <Link to="/about" className="hover:text-white underline underline-offset-4">About</Link>
          <Link to="/safety" className="hover:text-white underline underline-offset-4">Safety</Link>
          <Link to="/privacy" className="hover:text-white underline underline-offset-4">Privacy</Link>
          <Link to="/contact" className="hover:text-white underline underline-offset-4">Contact</Link>
        </div>
        <p className="[text-shadow:_0_1px_6px_rgba(0,0,0,0.8)] font-medium text-xs sm:text-sm">{BRAND.legalCopyright}</p>
      </footer>
    </div>
  );
};
