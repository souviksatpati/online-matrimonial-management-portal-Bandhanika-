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
  LogOut,
  X,
} from 'lucide-react';
import sou1280Avif from '../../assets/sou-1280.avif';
import sou1920Avif from '../../assets/sou-1920.avif';
import sou2560Avif from '../../assets/sou-2560.avif';
import sou1280Webp from '../../assets/sou-1280.webp';
import sou1920Webp from '../../assets/sou-1920.webp';
import sou2560Webp from '../../assets/sou-2560.webp';
import souFallbackPng from '../../assets/sou.png';
import logoImg from '../../assets/brand/logo.png';
import { useSeoMeta } from '../../utils/useSeoMeta.js';

export const LandingPage: React.FC = () => {
  const { user, requestSignOut, signedOutNotice, clearSignedOutNotice } = useAuth();
  const [searchParams] = useSearchParams();
  const isSignedIn = !!user || searchParams.get('preview') === 'signed_in';

  useSeoMeta({
    title: HERO_COPY.seoTitle,
    description: HERO_COPY.seoDescription,
    noIndex: false,
  });

  const renderPrimaryCta = () =>
    isSignedIn ? (
      <div className="space-y-1.5">
        <Link
          to="/dashboard"
          id="hero-primary-btn"
          className="w-full md:w-auto inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white font-bold text-base shadow-xl border border-rose-400/30 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#2b0612]"
        >
          <LayoutDashboard className="w-5 h-5" />
          <span>Go to Dashboard</span>
        </Link>
        <div>
          <button
            type="button"
            id="hero-not-you-signout"
            onClick={requestSignOut}
            className="inline-flex items-center min-h-[44px] px-1 text-xs font-semibold text-white/90 hover:text-white underline underline-offset-4"
          >
            Not you? Sign out
          </button>
        </div>
      </div>
    ) : (
      <Link
        to="/login"
        id="hero-primary-btn"
        className="w-full md:w-auto inline-flex items-center justify-center gap-2.5 min-h-[52px] px-6 py-3 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white font-bold text-base shadow-xl border border-rose-400/30 transition focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#2b0612]"
      >
        <span>Sign in / Sign up with Google</span>
        <ArrowRight className="w-5 h-5" />
      </Link>
    );

  const renderTrustAndFooter = () => (
    <>
      <div className="flex flex-col sm:flex-row sm:flex-wrap items-start sm:items-center gap-y-2 gap-x-4 text-[13px] sm:text-xs text-white/95 font-semibold [text-shadow:_0_1px_4px_rgba(0,0,0,0.75)]">
        <div className="flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>Email-verified profiles</span>
        </div>
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-rose-300 shrink-0" />
          <span>Built with DPDP Act privacy principles</span>
        </div>
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-rose-300 shrink-0" />
          <span>Report and block tools built in</span>
        </div>
      </div>
    </>
  );

  const renderFooter = () => (
    <footer className="relative z-20 shrink-0 w-full px-4 md:px-8 lg:px-12 xl:px-16 pb-safe pt-2 text-xs text-white/90 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 bg-[#4a0e21] md:bg-transparent">
      <div className="flex flex-wrap items-center gap-x-2.5 md:gap-x-4 gap-y-0 text-white/85 [text-shadow:_0_1px_4px_rgba(0,0,0,0.8)]">
        <Link to="/how-it-works" className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 hover:text-white underline underline-offset-4">
          How It Works
        </Link>
        <Link to="/plans" className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 hover:text-white underline underline-offset-4">
          Plans
        </Link>
        <Link to="/about" className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 hover:text-white underline underline-offset-4">
          About
        </Link>
        <Link to="/safety" className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 hover:text-white underline underline-offset-4">
          Safety
        </Link>
        <Link to="/privacy" className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 hover:text-white underline underline-offset-4">
          Privacy
        </Link>
        <Link to="/terms" className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 hover:text-white underline underline-offset-4">
          Terms
        </Link>
        <Link to="/contact" className="inline-flex items-center min-h-[44px] md:min-h-0 px-1 hover:text-white underline underline-offset-4">
          Contact
        </Link>
      </div>
      <p className="text-sm sm:text-xs [text-shadow:_0_1px_4px_rgba(0,0,0,0.8)] font-medium">
        {BRAND.legalCopyright}
      </p>
    </footer>
  );

  return (
    <div className="relative min-h-[100dvh] min-h-[100svh] md:h-svh md:overflow-hidden w-full overflow-x-clip flex flex-col justify-between bg-[#4a0e21]">
      {signedOutNotice && (
        <div
          role="status"
          className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,380px)] bg-emerald-950/95 text-emerald-50 border border-emerald-700 rounded-xl px-4 py-2.5 shadow-xl flex items-center justify-between gap-2 text-xs font-semibold"
        >
          <span>{signedOutNotice}</span>
          <button
            type="button"
            onClick={clearSignedOutNotice}
            aria-label="Dismiss sign out message"
            className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-lg hover:bg-emerald-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ═══ DESKTOP & TABLET (md+) SHARP HERO PHOTO + MAROON TEXT GRADIENT ═══ */}
      <div className="hidden md:block absolute inset-0 z-0 overflow-hidden pointer-events-none select-none bg-[#4a0e21]">
        <picture>
          <source
            type="image/avif"
            srcSet={`${sou1280Avif} 1280w, ${sou1920Avif} 1920w, ${sou2560Avif} 2560w`}
            sizes="62vw"
          />
          <source
            type="image/webp"
            srcSet={`${sou1280Webp} 1280w, ${sou1920Webp} 1920w, ${sou2560Webp} 2560w`}
            sizes="62vw"
          />
          <img
            src={souFallbackPng}
            alt="Indian wedding couple smiling together"
            width={1344}
            height={756}
            fetchPriority="high"
            decoding="async"
            className="absolute right-0 top-0 h-full w-[62%] object-cover object-[42%_18%]"
          />
        </picture>
      </div>

      <div
        className="hidden md:block absolute inset-0 z-10 pointer-events-none"
        style={{
          background:
            'linear-gradient(to right, #531227 0%, #4a0e21 37%, rgba(74, 14, 33, 0.72) 42%, rgba(74, 14, 33, 0) 49%)',
        }}
        aria-hidden="true"
      />

      {/* ═══ MOBILE (< md): PHOTO ON TOP + TEXT BELOW ═══ */}
      <div className="md:hidden flex flex-col flex-1">
        <div className="relative w-full h-[46svh] min-h-[250px] max-h-[430px] overflow-hidden shrink-0">
          <picture>
            <source
              type="image/avif"
              srcSet={`${sou1280Avif} 1280w, ${sou1920Avif} 1920w`}
              sizes="100vw"
            />
            <source
              type="image/webp"
              srcSet={`${sou1280Webp} 1280w, ${sou1920Webp} 1920w`}
              sizes="100vw"
            />
            <img
              src={souFallbackPng}
              alt="Indian wedding couple smiling together"
              width={1344}
              height={756}
              fetchPriority="high"
              decoding="async"
              className="w-full h-full object-cover object-[55%_14%]"
            />
          </picture>
          <div
            className="absolute inset-x-0 bottom-0 h-24 pointer-events-none"
            style={{
              background: 'linear-gradient(to top, #4a0e21 0%, rgba(74, 14, 33, 0.65) 45%, rgba(74, 14, 33, 0) 100%)',
            }}
            aria-hidden="true"
          />
          {/* Mobile Top Bar over Photo */}
          <header className="absolute top-0 inset-x-0 z-20 px-4 pt-3 pt-safe flex items-center justify-between gap-2">
            <Link
              to="/"
              className="inline-flex items-center min-h-[44px] min-w-[44px] cursor-pointer bg-white/95 rounded-xl px-2.5 py-1.5 shadow-md border border-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 shrink-0"
              aria-label="Bandhanika, go to home page"
            >
              <img
                src={logoImg}
                alt="Bandhanika, go to home page"
                className="h-8 w-auto object-contain"
                width={96}
                height={32}
              />
            </Link>

            {isSignedIn ? (
              <div className="flex items-center gap-2">
                <Link
                  to="/dashboard"
                  id="mobile-header-action-btn"
                  className="inline-flex items-center justify-center min-h-[44px] px-3.5 py-2 rounded-xl font-bold text-xs text-rose-700 bg-white shadow-md border border-white"
                >
                  <LayoutDashboard className="w-4 h-4 mr-1.5 text-rose-600" />
                  <span>Dashboard</span>
                </Link>
                <button
                  type="button"
                  id="mobile-header-signout-btn"
                  onClick={requestSignOut}
                  aria-label="Sign out"
                  className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-white/95 text-rose-700 shadow-md border border-white"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                id="mobile-header-action-btn"
                className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] px-4 py-2 rounded-xl font-bold text-xs text-rose-700 bg-white shadow-md border border-white"
              >
                <KeyRound className="w-4 h-4 mr-1.5 text-rose-600" />
                <span>Sign In</span>
              </Link>
            )}
          </header>
        </div>

        {/* Mobile Maroon Text Panel */}
        <main className="flex-1 bg-[#2b0612] px-4 pt-2 pb-3 flex flex-col justify-between gap-4">
          <div className="flex flex-col gap-3.5 text-left">
            <div className="inline-flex self-start items-center gap-2 px-3 py-1 rounded-full bg-rose-500/25 border border-rose-300/40 text-rose-100 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5 text-rose-300 shrink-0" />
              <span>{HERO_COPY.badge}</span>
            </div>

            <h1
              className="md:hidden"
              style={{
                fontFamily: "'Playfair Display', Georgia, serif",
                fontSize: 'clamp(1.85rem, 7.6vw, 2.5rem)',
                lineHeight: 1.1,
                fontWeight: 700,
                letterSpacing: '-0.02em',
                color: '#FFF8EE',
              }}
            >
              <span className="block">{HERO_COPY.headlineLine1}</span>
              <span className="block bg-gradient-to-r from-[#FFE08A] to-[#E9A93B] bg-clip-text text-transparent">
                {HERO_COPY.headlineLine2}
              </span>
            </h1>

            <p className="text-[15px] leading-relaxed">
              <span className="font-semibold" style={{ color: '#FFF8EE' }}>
                {HERO_COPY.paragraphLead}
              </span>{' '}
              <span className="font-normal" style={{ color: 'rgba(255, 248, 238, 0.88)' }}>
                {HERO_COPY.paragraphBody}
              </span>
            </p>

            <div className="pt-1">{renderPrimaryCta()}</div>
            {renderTrustAndFooter()}
          </div>
        </main>
      </div>

      {/* ═══ DESKTOP & TABLET (md+) HEADER + HERO CONTENT ═══ */}
      <header className="hidden md:flex relative z-20 shrink-0 w-full px-8 lg:px-12 xl:px-16 pt-4 items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] min-w-[44px] cursor-pointer bg-white/95 hover:bg-white rounded-xl px-2.5 py-1.5 shadow-md border border-white/70 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 shrink-0"
          aria-label="Bandhanika, go to home page"
        >
          <img
            src={logoImg}
            alt="Bandhanika, go to home page"
            className="h-10 w-auto object-contain"
            width={96}
            height={40}
          />
        </Link>

        {isSignedIn ? (
          <div className="flex items-center gap-2">
            <Link
              to="/dashboard"
              id="header-action-btn"
              className="inline-flex items-center justify-center shrink-0 min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm text-rose-700 bg-white hover:bg-rose-50 shadow-md border border-white focus:outline-none focus:ring-2 focus:ring-rose-400 transition"
            >
              <LayoutDashboard className="w-4 h-4 mr-1.5 text-rose-600" />
              <span>Go to Dashboard</span>
            </Link>
            <button
              type="button"
              onClick={requestSignOut}
              aria-label="Sign out"
              className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl bg-white/95 hover:bg-rose-50 text-rose-700 shadow-md border border-white transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            id="header-action-btn"
            className="inline-flex items-center justify-center shrink-0 min-h-[44px] px-4 py-2 rounded-xl font-bold text-sm text-rose-700 bg-white hover:bg-rose-50 shadow-md border border-white focus:outline-none focus:ring-2 focus:ring-rose-400 transition"
          >
            <KeyRound className="w-4 h-4 mr-1.5 text-rose-600" />
            <span>Sign In</span>
          </Link>
        )}
      </header>

      <main className="hidden md:flex relative z-20 flex-1 items-center w-full px-8 lg:px-12 xl:px-16 py-2">
        <div className="w-full md:w-[48vw] lg:w-[39vw] lg:max-w-[660px] text-left flex flex-col gap-5 sm:gap-6 hero-fade-up">
          <div className="inline-flex self-start items-center gap-2 px-3 py-1 rounded-full bg-rose-500/25 border border-rose-300/40 text-rose-100 text-xs font-semibold backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5 text-rose-300 shrink-0" />
            <span>{HERO_COPY.badge}</span>
          </div>

          <h1
            className="hidden md:block"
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

          <div className="pt-1">{renderPrimaryCta()}</div>
          {renderTrustAndFooter()}
        </div>
      </main>

      {renderFooter()}
    </div>
  );
};
