import React from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { Shield, AlertTriangle, Eye, Lock, PhoneOff, Flag, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export const SafetyCenterPage: React.FC = () => {
  useSeoMeta({
    title: 'Safety Center & Guidelines',
    description: 'Learn how Bandhanika protects you and practical tips for meeting matrimonial matches safely.',
  });

  const tips = [
    {
      title: 'Never Send Money, Crypto, or Gifts',
      desc: 'No genuine matrimonial prospect will ask for financial assistance, travel fares, medical funds, or investment schemes. Any request for money is an immediate red flag.',
      icon: PhoneOff,
      danger: true,
    },
    {
      title: 'Keep Early Conversations on Bandhanika',
      desc: 'Use our built-in real-time chat. Our automated scam guardrails protect you from financial fraud and unsolicited harassment. Do not rush to WhatsApp or phone calls.',
      icon: Lock,
      danger: false,
    },
    {
      title: 'Meet in Safe, Public Venues',
      desc: 'When meeting for the first time, choose well-lit, busy public cafes or restaurants during daylight hours. Never agree to meet in isolated or private locations.',
      icon: Users,
      danger: false,
    },
    {
      title: 'Inform Family or a Trusted Friend',
      desc: 'Always tell a family member or close friend where you are going, who you are meeting, and when you expect to return. Keep your phone charged and location sharing active.',
      icon: Eye,
      danger: false,
    },
    {
      title: 'Protect Confidential Documents',
      desc: 'Never share copies of your bank statements, Aadhaar card, PAN card, or property documents with any prospective match or family before formal verification.',
      icon: Shield,
      danger: false,
    },
    {
      title: 'Report Suspicious Behavior Promptly',
      desc: 'If someone asks for money, behaves disrespectfully, or appears to use stolen photos, click "Report Member" immediately. Our Trust & Safety team acts within 24 hours.',
      icon: Flag,
      danger: true,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Trust, Safety & Security
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            Bandhanika Safety Center
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Your safety and emotional well-being are our highest priority. Learn about our built-in protection tools and guidelines for safe matchmaking.
          </p>
        </div>

        {/* Safety Warning Banner */}
        <div className="bg-rose-950 text-white rounded-2xl p-6 sm:p-8 border border-rose-900 shadow-md flex items-start gap-4">
          <div className="p-3 bg-rose-900/60 rounded-xl text-rose-300 shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1.5 text-xs sm:text-sm">
            <h2 className="text-base font-bold text-white">Zero Tolerance for Financial Solicitations</h2>
            <p className="text-rose-200 leading-relaxed">
              Bandhanika staff and genuine matrimonial applicants will NEVER ask you for funds, OTPs, passwords, or credit card details. Immediately block and report anyone demanding financial transfers.
            </p>
          </div>
        </div>

        {/* Tips Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tips.map((tip, idx) => {
            const Icon = tip.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-3 hover:border-slate-300 transition"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                      tip.danger ? 'bg-rose-50 text-rose-600' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">{tip.title}</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{tip.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Reporting Process */}
        <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm space-y-4">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Flag className="w-5 h-5 text-rose-600" />
            <span>How to Report a Concern</span>
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Every profile card and active chat screen includes an intuitive <strong>"Report Member"</strong> button. When submitting a report:
          </p>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700">
            <li>Select the accurate violation category (Scam / Solicitations, Impersonation, Abusive Content, Dowry Demand).</li>
            <li>Optionally attach relevant chat evidence snapshots. (Admins cannot read personal chats unless you explicitly attach them as evidence per PRD Section 10).</li>
            <li>Submit. Our moderation queue prioritizes risk-scored cases and updates you transparently.</li>
          </ol>
        </div>

        {/* Grievance Link */}
        <div className="text-center pt-2">
          <Link
            to="/grievance"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-rose-700 hover:text-rose-800 underline"
          >
            Learn about statutory DPDP Grievance Redressal →
          </Link>
        </div>
      </div>
    </div>
  );
};
