import React from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { BRAND } from '../../content/brand.js';
import { ShieldCheck, HeartHandshake, Lock, CheckCircle2 } from 'lucide-react';
import { Link } from 'react-router-dom';

export const AboutPage: React.FC = () => {
  useSeoMeta({
    title: 'About Us',
    description: 'Learn about Bandhanika, our mission, values, and privacy-first commitment to Indian matrimony.',
  });

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-4">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Our Story & Values
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            About {BRAND.name}
          </h1>
          <p className="text-lg text-slate-600 font-serif italic">
            "{BRAND.tagline}"
          </p>
        </div>

        {/* Mission Statement */}
        <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200 space-y-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-rose-600" />
            <span>A Matrimonial Space Built for Dignity</span>
          </h2>
          <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
            In modern India, finding a compatible life partner should not involve intrusive phone calls from commission-seeking brokers, public exposure of personal phone numbers, or misleading claims.
          </p>
          <p className="text-slate-700 leading-relaxed text-sm sm:text-base">
            Bandhanika was created to place full control back into the hands of real applicants. We believe that genuine connections happen when both individuals share mutual consent, clear expectations, and uncompromised privacy.
          </p>
        </div>

        {/* 4 Core Pillars */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
            <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-600 font-bold mb-3">
              <Lock className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Privacy by Architecture</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Phone numbers, email addresses, and private photos are never displayed publicly. Contact exchange requires deliberate, mutual consent with audit logs.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 font-bold mb-3">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Contact-Verified Profiles</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Every applicant verifies their mobile number and email. We never make unearned claims like "100% verified" or "fake-free", but hold every account to high verification standards.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 font-bold mb-3">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Reciprocal Matching</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Match scores represent two-way preference similarity rather than guaranteed compatibility. We never expose your confidential partner preferences to other members.
            </p>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-2">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 font-bold mb-3">
              <HeartHandshake className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-slate-900 text-base">Zero Commercial Dowry or Brokerage</h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Our community strictly enforces zero tolerance for dowry solicitations, caste discrimination, or commercial marriage middlemen. Violations trigger swift, permanent bans.
            </p>
          </div>
        </div>

        {/* Call to action */}
        <div className="text-center pt-6">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#C81E3D] hover:bg-[#b01633] text-white font-bold rounded-xl shadow-md transition"
          >
            <span>Begin Your Journey</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
