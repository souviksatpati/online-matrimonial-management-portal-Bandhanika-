import React from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  ShieldCheck,
  Lock,
  Heart,
  Sparkles,
  ArrowRight,
  UserCheck,
  CheckCircle2,
  PhoneCall,
  KeyRound,
} from 'lucide-react';
import headerImg from '../../assets/header.png';

export const LandingPage: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen text-slate-900 flex flex-col">
      {/* ─── Hero Section ────────────────────────────────────────── */}
      <section className="relative overflow-hidden pt-8 pb-16 lg:pt-14 lg:pb-24 border-b border-slate-200 bg-gradient-to-b from-white via-rose-50/20 to-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Column: Headline & CTA */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-rose-100 text-rose-700 text-xs sm:text-sm font-semibold tracking-wide">
                <Sparkles className="w-4 h-4 text-rose-600" />
                <span>Applicant-Only &middot; Privacy-First Matrimony for India</span>
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-extrabold text-slate-900 tracking-tight leading-tight">
                Find Your Life Partner with{' '}
                <span className="text-rose-600 underline decoration-rose-300 decoration-wavy underline-offset-8">
                  Direct Dignity
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                No third-party brokers, no hidden agents, no public phone number leaks. Connect directly with serious, verified matrimonial applicants across India under complete privacy and mutual consent.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                <Link
                  to="/register"
                  id="explore-register-btn"
                  className="w-full sm:w-auto px-8 py-3.5 bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-bold rounded-xl shadow-lg shadow-rose-600/25 hover:shadow-xl hover:shadow-rose-600/35 transition duration-200 text-base flex items-center justify-center gap-2 group"
                >
                  <Compass className="w-5 h-5 group-hover:rotate-45 transition-transform duration-300" />
                  <span>Explore & Register Free</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <Link
                  to="/login"
                  className="w-full sm:w-auto px-7 py-3.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold rounded-xl transition duration-200 text-base flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-4 h-4 text-slate-500" />
                  <span>Applicant Sign In</span>
                </Link>
              </div>

              {/* Trust Badges */}
              <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-6 text-xs text-slate-500 font-medium">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>100% Verified Contacts</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-rose-600" />
                  <span>DPDP Act 2023 Compliant</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-rose-600" />
                  <span>No Fake or Broker Profiles</span>
                </div>
              </div>
            </div>

            {/* Right Column: Hero Image (header.png) */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              <div className="relative w-full max-w-lg lg:max-w-none">
                {/* Decorative glow background */}
                <div className="absolute -inset-1.5 bg-gradient-to-r from-rose-500 to-pink-500 rounded-3xl blur-xl opacity-30 animate-pulse"></div>

                {/* Hero Photo Card */}
                <div className="relative bg-white rounded-2xl p-2 sm:p-3 shadow-2xl border border-rose-100 overflow-hidden">
                  <img
                    src={headerImg}
                    alt="Applicant Matrimonial Portal - Authentic Partner Match"
                    className="w-full h-auto object-cover rounded-xl shadow-inner max-h-[460px]"
                    loading="eager"
                  />
                  {/* Floating floating badge over image */}
                  <div className="absolute bottom-6 left-6 right-6 bg-white/95 backdrop-blur-sm rounded-xl p-3 border border-rose-100 shadow-lg flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-rose-50 flex items-center justify-center text-rose-600">
                        <Heart className="w-5 h-5 fill-rose-500 text-rose-500" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Direct Applicant Matching</p>
                        <p className="text-[11px] text-slate-500">Contact shared only after mutual consent</p>
                      </div>
                    </div>
                    <Link
                      to="/register"
                      className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg shadow-sm whitespace-nowrap"
                    >
                      Join Now
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Pillars / Why Us Section ───────────────────────────── */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16">
            <h2 className="text-xs sm:text-sm font-bold text-rose-600 uppercase tracking-widest">
              Core Principles
            </h2>
            <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Why Genuine Applicants Choose This Portal
            </p>
            <p className="mt-3 text-sm sm:text-base text-slate-600">
              Traditional portals are filled with unverified numbers, commercial agents, and public spam. We built a platform designed purely for real marriage seekers.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Feature 1 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-rose-300 hover:shadow-md transition-all duration-200">
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-5">
                <UserCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">100% Applicant-Driven</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Profiles are created and managed directly by the applicant or authorized parent delegate. No middle-agents, commission brokers, or bulk agency uploads.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-rose-300 hover:shadow-md transition-all duration-200">
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-5">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Zero Public Contact Leaks</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Phone numbers and email addresses are never displayed in public search. They can only be accessed after two applicants mutually accept an invitation.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-rose-300 hover:shadow-md transition-all duration-200">
              <div className="w-12 h-12 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center mb-5">
                <PhoneCall className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Dual OTP Verification</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Every account requires verified email and Indian mobile number verification via secure OTP before gaining Contact Verified (Level 1) status.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Call to Action Banner ───────────────────────────────── */}
      <section className="bg-gradient-to-r from-rose-600 to-rose-700 py-12 text-white mt-auto">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 text-center space-y-5">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Ready to find your match with complete privacy?
          </h2>
          <p className="text-rose-100 text-sm sm:text-base max-w-xl mx-auto">
            Take the first step. Register in 2 minutes, verify your email and mobile, and connect with serious applicants.
          </p>
          <div className="pt-2">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-8 py-3 bg-white text-rose-600 hover:bg-rose-50 font-bold rounded-xl shadow-lg transition duration-200 text-sm sm:text-base"
            >
              <span>Explore & Get Started</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────────── */}
      <footer className="bg-slate-900 text-slate-400 py-8 text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>&copy; {new Date().getFullYear()} Applicant Matrimonial Portal. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>Digital Personal Data Protection Act, 2023 Compliant</span>
            <Link to="/register" className="hover:text-white transition">Register</Link>
            <Link to="/login" className="hover:text-white transition">Sign In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
