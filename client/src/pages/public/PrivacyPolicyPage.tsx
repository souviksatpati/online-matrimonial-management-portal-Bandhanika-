import React from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { AlertTriangle, ShieldCheck, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PrivacyPolicyPage: React.FC = () => {
  useSeoMeta({
    title: 'Privacy Policy',
    description: 'Privacy Policy of Bandhanika formulated under the principles of the Indian Digital Personal Data Protection Act, 2023.',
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
              This Privacy Policy reflects our production data architecture and compliance with the Digital Personal Data Protection (DPDP) Act, 2023. It must undergo final review by legal counsel before commercial launch.
            </p>
          </div>
        </div>

        {/* Title */}
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            DPDP Act 2023 Architecture
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-slate-900">
            Bandhanika Privacy Policy
          </h1>
          <p className="text-xs text-slate-500">Effective Date: December 2026 • Version 1.1 (Draft)</p>
        </div>

        {/* Content Body */}
        <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6 text-sm text-slate-700 leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Commitment to Privacy & Lawful Purpose</h2>
            <p>
              Bandhanika Matrimonial Services Pvt. Ltd. ("Bandhanika", "we", "our") is dedicated to protecting the privacy and dignity of our matrimonial applicants ("Data Principals"). All personal data collected is processed exclusively for the purpose of facilitating genuine matrimonial discovery and communication under the Digital Personal Data Protection Act, 2023 ("DPDP Act").
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Categories of Data Collected</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Contact Credentials:</strong> Verified mobile phone number and verified email address for account authentication and OTP security.</li>
              <li><strong>Matrimonial Profile Details:</strong> Full name, gender, date of birth, marital status, religion, mother tongue, education, occupation, and approximate location.</li>
              <li><strong>Photographs:</strong> Uploaded user photos which are metadata-stripped (removing EXIF, camera, and GPS coordinates) and stored in non-public, authenticated private storage.</li>
              <li><strong>Partner Preferences:</strong> Confidential age, location, and lifestyle criteria used strictly for reciprocal compatibility calculation.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Non-Public Contact Protection & Mutual Consent</h2>
            <p>
              We guarantee that your phone number and email are never displayed publicly on search results or discovery profiles. Contact exchange occurs solely when:
            </p>
            <ol className="list-decimal pl-5 space-y-1">
              <li>Both applicants mutually accept an Interest Request.</li>
              <li>One applicant submits a Contact Share Request.</li>
              <li>The other applicant explicitly accepts the request for that specific contact channel.</li>
            </ol>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Data Principal Rights (DPDP Section 11–14)</h2>
            <p>As a Data Principal registered on Bandhanika, you enjoy statutory rights:</p>
            <ul className="list-disc pl-5 space-y-1">
              <li><strong>Right to Access:</strong> You can export a full copy of your personal data archive from your Account Settings anytime.</li>
              <li><strong>Right to Correction:</strong> You can update or amend any inaccurate profile information at any time.</li>
              <li><strong>Right to Erasure (Account Deletion):</strong> When you request deletion, your profile is immediately hidden from other members. After a 30-day grace period, all profile data, photos, and chat snapshots are permanently purged.</li>
              <li><strong>Right to Withdraw Consent:</strong> You can pause or deactivate your profile with immediate effect.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">5. Aadhaar and Sensitive Identity Documents</h2>
            <p>
              Bandhanika does NOT store Aadhaar numbers or keep physical identity document files indefinitely. Any document submitted during Level 2 or Level 3 verification is retained only for the minimum duration required for administrative review and purged according to our automated retention policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">6. Data Security & Storage</h2>
            <p>
              All passwords are encrypted with Argon2id. Communications utilize TLS 1.3 encryption. Private files are served only through expiring, cryptographic signed links that verify viewer access rights on every request.
            </p>
          </section>

          <section className="space-y-2 border-t border-slate-100 pt-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-rose-600" />
              <span>7. Grievance Officer Details</span>
            </h2>
            <p>
              In accordance with Section 10(5) of the DPDP Act 2023, Data Principals may direct questions, privacy concerns, or grievance redressal requests to:
            </p>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1 text-slate-700">
              <p><strong>Designation:</strong> Statutory Grievance Redressal Officer</p>
              <p><strong>Entity:</strong> Bandhanika Matrimonial Services Pvt. Ltd.</p>
              <p className="flex items-center gap-1.5 text-rose-700 font-semibold">
                <Mail className="w-3.5 h-3.5" />
                <a href="mailto:grievance@bandhanika.com">grievance@bandhanika.com</a>
              </p>
              <p><strong>Statutory SLA:</strong> Acknowledged within 24 hours, resolved within 7 calendar days.</p>
            </div>
          </section>
        </div>

        <div className="text-center text-xs text-slate-500">
          Have questions about your data? <Link to="/contact" className="text-rose-700 font-semibold underline">Contact our support team</Link>.
        </div>
      </div>
    </div>
  );
};
