import React, { useState } from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { ChevronDown, HelpCircle, Search } from 'lucide-react';
import { Link } from 'react-router-dom';

interface FaqItem {
  q: string;
  a: string;
  category: string;
}

export const FaqPage: React.FC = () => {
  useSeoMeta({
    title: 'Frequently Asked Questions (FAQ)',
    description: 'Find clear answers regarding privacy, verification, mutual interest limits, and membership plans on Bandhanika.',
  });

  const [activeTab, setActiveTab] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const faqs: FaqItem[] = [
    {
      category: 'privacy',
      q: 'How does Bandhanika protect my phone number and email?',
      a: 'Under our strict privacy architecture, your phone number and email address are never displayed publicly on your profile. They can only be shared with an accepted connection through an explicit, per-field request and consent workflow.',
    },
    {
      category: 'privacy',
      q: 'Can search engines like Google index my matrimonial profile?',
      a: 'No. All applicant and admin pages are delivered with strict "noindex, nofollow" HTTP and meta headers. Only registered and authenticated applicants can view eligible matrimonial profiles.',
    },
    {
      category: 'privacy',
      q: 'How do "Hide from specific people" rules work?',
      a: 'You can silently hide your profile by Matrimony ID, whole city, or current employer. The exclusion is reciprocal and invisible: neither you nor the excluded parties will appear in each other\'s search results or recommendations.',
    },
    {
      category: 'verification',
      q: 'What does "Contact-verified" mean on Bandhanika?',
      a: 'Every member must verify their mobile phone number and email address via live OTP before their profile can be activated. We do not make misleading claims like "100% verified" or "fake-free", but maintain rigorous verification tiers.',
    },
    {
      category: 'verification',
      q: 'Do you store government ID cards or Aadhaar numbers?',
      a: 'No. In strict compliance with the Indian DPDP Act 2023, Bandhanika does not accept or store Aadhaar numbers or identity document files beyond the immediate decision window.',
    },
    {
      category: 'messaging',
      q: 'Can anyone message me directly on Bandhanika?',
      a: 'No. Bandhanika is built on mutual consent. A conversation only opens after an interest request has been sent and explicitly accepted by both parties. Unsolicited contact is impossible.',
    },
    {
      category: 'messaging',
      q: 'Why are phone numbers or social links masked in early messages?',
      a: 'To safeguard applicants against financial scams and off-platform harassment, phone numbers, UPI handles, and external links are masked in early chat messages until both users agree to contact sharing.',
    },
    {
      category: 'plans',
      q: 'Is Bandhanika free to use?',
      a: 'Yes! Core search, sending interests (with fair daily limits), mutual-consent messaging, and all trust and safety features are 100% free forever (Decision D4). Paid plans only raise daily volume limits and unlock advanced search filters.',
    },
    {
      category: 'plans',
      q: 'Do paid plans auto-renew automatically?',
      a: 'No. We do not practice hidden auto-renewals or unexpected recurring credit card deductions. When a plan expires, you simply roll back to the Free tier without interruption.',
    },
  ];

  const filteredFaqs = faqs.filter((faq) => {
    const matchesTab = activeTab === 'all' || faq.category === activeTab;
    const matchesSearch =
      faq.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.a.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Answers & Clarity
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            Frequently Asked Questions
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Everything you need to know about privacy, security, limits, and authentic matchmaking on Bandhanika.
          </p>
        </div>

        {/* Search Bar */}
        <div className="relative max-w-md mx-auto">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search questions (e.g., privacy, plans, verification)..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto sm:justify-center gap-2 pb-1">
          {[
            { id: 'all', label: 'All Questions' },
            { id: 'privacy', label: 'Privacy & Data' },
            { id: 'verification', label: 'Verification' },
            { id: 'messaging', label: 'Chat & Consent' },
            { id: 'plans', label: 'Plans & Payments' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`min-h-[44px] shrink-0 px-4 py-2 rounded-lg text-xs font-bold transition ${
                activeTab === tab.id
                  ? 'bg-rose-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center border border-slate-200 text-slate-500 text-sm">
              No questions found matching your search. Try different terms or contact our support team.
            </div>
          ) : (
            filteredFaqs.map((faq, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={idx}
                  className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden transition"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 focus:outline-none focus:ring-2 focus:ring-rose-500/50"
                  >
                    <span className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                      <HelpCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      {faq.q}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-rose-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Help Card */}
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center space-y-2">
          <h3 className="font-bold text-rose-900 text-base">Still have questions?</h3>
          <p className="text-xs text-rose-800">
            Our team is available to assist you with any inquiries or concerns.
          </p>
          <div className="pt-2">
            <Link
              to="/contact"
              className="inline-block px-5 py-2 bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold rounded-xl transition"
            >
              Contact Support Desk
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
