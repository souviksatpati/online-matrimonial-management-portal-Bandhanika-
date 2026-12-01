import React from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { AlertTriangle, Scale, ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

export const TermsOfServicePage: React.FC = () => {
  useSeoMeta({
    title: 'Terms of Service',
    description: 'Terms of Service and Community Rules for Bandhanika matrimonial platform.',
  });

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Lawyer Review Advisory Notice */}
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm">
            <p className="font-bold">Draft Document – Subject to Final Legal Review</p>
            <p className="mt-0.5 text-amber-800">
              These Terms of Service articulate the non-negotiable community rules, anti-dowry standards, and legal conditions of Bandhanika. They must undergo formal review by an Indian legal practitioner prior to commercial operations.
            </p>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Terms & Conditions
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900">
            Bandhanika Terms of Service
          </h1>
          <p className="text-xs text-slate-500">Effective Date: December 2026 • Version 1.1 (Draft)</p>
        </div>

        {/* Terms Content */}
        <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Scale className="w-5 h-5 text-rose-600" />
              <span>1. Eligibility & Minimum Age</span>
            </h2>
            <p>
              By registering on Bandhanika, you represent and warrant that you are legally competent and eligible to enter into a matrimonial contract under applicable Indian law:
            </p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Female applicants must have attained the age of 18 years.</li>
              <li>Male applicants must have attained the age of 21 years (as governed by statutory Indian marriage laws).</li>
              <li>You are legally single, divorced, or widowed, and not currently married without a final decree of divorce.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-rose-600" />
              <span>2. Absolute Anti-Dowry Prohibition</span>
            </h2>
            <p>
              In strict accordance with the Dowry Prohibition Act, 1961, Bandhanika strictly prohibits the giving, taking, demanding, or abetting of dowry in any form. Any profile, communication, or message attempting to solicit dowry or gifts will be permanently banned immediately and reported to relevant authorities where warranted.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Direct Applicant Ownership & Family Delegates</h2>
            <p>
              Bandhanika accounts belong directly to the matrimonial applicant. Parents, relatives, or guardians may only access or assist an applicant's account via the Family Delegate feature after the adult applicant has given explicit, OTP-verified consent. Commercial marriage brokers and unauthorized agents are strictly prohibited.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Prohibited Conduct</h2>
            <p>Members agree NEVER to:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li>Impersonate any other individual or submit fraudulent photographs.</li>
              <li>Request money, loans, gifts, air tickets, or financial assistance from any member.</li>
              <li>Harass, stalk, abuse, or send unsolicited obscene content.</li>
              <li>Scrape or copy member data using automated bots, crawlers, or screen scrapers.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. Moderation & Two-Reviewer Permanent Bans</h2>
            <p>
              To protect community safety while preventing unilateral admin abuse, a permanent ban requires independent review and co-signing by two administrative reviewers. Members subjected to moderation actions retain the right to appeal once through our Trust & Safety queue.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">6. Membership Plans & Refund Policy</h2>
            <p>
              Core matchmaking, search, and safety features are free. Paid plans raise daily limits and provide advanced filters. Subscriptions are voluntary and do not auto-renew without notification. Refund requests submitted within 7 days with valid cause are processed pursuant to our Fair Billing Policy.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-4">
            <h2 className="text-lg font-bold text-slate-900">7. Governing Law & Jurisdiction</h2>
            <p>
              These Terms are governed by and construed in accordance with the laws of the Republic of India. Any dispute arising out of or relating to these terms shall be subject to the exclusive jurisdiction of the competent courts in Kolkata, West Bengal, India.
            </p>
          </section>
        </div>

        <div className="text-center text-xs text-slate-500">
          Questions about these terms? Please visit our <Link to="/contact" className="text-rose-700 font-semibold underline">Contact Desk</Link>.
        </div>
      </div>
    </div>
  );
};
