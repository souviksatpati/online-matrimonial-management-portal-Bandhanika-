import React from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { UserCheck, Sliders, MessageCircle, Heart, Phone, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';

export const HowItWorksPage: React.FC = () => {
  useSeoMeta({
    title: 'How It Works',
    description: 'Learn step-by-step how Bandhanika works: from secure registration and mutual consent to private contact sharing.',
  });

  const steps = [
    {
      step: '01',
      title: 'Register & Verify Contact',
      desc: 'Sign up with your mobile number and email. We send an OTP to verify that you are a real person with direct account ownership.',
      icon: UserCheck,
    },
    {
      step: '02',
      title: 'Complete Your 7-Step Profile',
      desc: 'Fill out your background, education, occupation, lifestyle habits, and partner preferences in our step-by-step wizard.',
      icon: Sliders,
    },
    {
      step: '03',
      title: 'Discover Matches with Reciprocal Scores',
      desc: 'View daily personalized recommendations and filter matches based on strict must-haves and preference similarities.',
      icon: Heart,
    },
    {
      step: '04',
      title: 'Send and Accept Interests',
      desc: 'Express interest with an optional polite note. Only when both applicants agree does a private connection open.',
      icon: MessageCircle,
    },
    {
      step: '05',
      title: 'Mutual-Consent Safe Messaging',
      desc: 'Chat safely inside Bandhanika. Sensitive personal details like phone and UPI are shielded until both individuals approve contact exchange.',
      icon: Phone,
    },
    {
      step: '06',
      title: 'Family Delegate Access (Optional)',
      desc: 'Parents or trusted relatives can assist you through our Family Delegate mode with your explicit OTP consent and complete control.',
      icon: Shield,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-12">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            A Transparent Journey
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            How Bandhanika Works
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Six straightforward steps from creating your profile to finding your life partner, designed around mutual respect and zero harassment.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {steps.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm relative overflow-hidden group hover:border-rose-300 transition duration-200"
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-3xl font-extrabold text-slate-200 font-mono group-hover:text-rose-200 transition">
                    {item.step}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{item.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Security Box */}
        <div className="bg-rose-950 text-rose-100 rounded-2xl p-8 shadow-md border border-rose-900 space-y-3">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-rose-400" />
            <span>Always in Your Control</span>
          </h2>
          <p className="text-sm text-rose-200/90 leading-relaxed">
            You can pause your profile, block unwanted members, hide your identity from specific employers or cities, and delete your account with a 30-day grace period anytime.
          </p>
        </div>

        <div className="text-center pt-2">
          <Link
            to="/register"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-[#C81E3D] hover:bg-[#b01633] text-white font-bold rounded-xl shadow-md transition"
          >
            <span>Register Free Today</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
