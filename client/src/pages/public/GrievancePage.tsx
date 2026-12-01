import React, { useState, useEffect } from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { ShieldCheck, Mail, MapPin, Clock, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';

export const GrievancePage: React.FC = () => {
  useSeoMeta({
    title: 'Grievance Officer & DPDP Redressal',
    description: 'Statutory Grievance Redressal mechanism of Bandhanika under Section 10(5) of the Digital Personal Data Protection Act, 2023.',
  });

  const [officer, setOfficer] = useState<any>(null);

  useEffect(() => {
    fetch('/api/support/grievance-officer')
      .then((res) => res.json())
      .then((data) => setOfficer(data.data || null))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Statutory Redressal Mechanism
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            Grievance Officer
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Designated pursuant to Section 10(5) of the Digital Personal Data Protection Act, 2023 and the Information Technology (Intermediary Guidelines) Rules, 2021.
          </p>
        </div>

        {/* Officer Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-10 border border-slate-200 shadow-sm space-y-6">
          <div className="flex items-center gap-4 border-b border-slate-100 pb-6">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {officer?.name || 'Grievance Redressal Officer'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium">
                {officer?.title || 'Data Protection & Trust Redressal Authority'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm text-slate-700">
            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Official Email</span>
              <p className="font-semibold text-rose-700 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <a href={`mailto:${officer?.email || 'grievance@bandhanika.com'}`} className="hover:underline">
                  {officer?.email || 'grievance@bandhanika.com'}
                </a>
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Response & Resolution SLA</span>
              <p className="font-semibold text-slate-900 flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-600" />
                <span>{officer?.resolutionTimeframe || 'Acknowledged within 24h, resolved within 7 days'}</span>
              </p>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Physical Address for Service of Notice</span>
              <p className="text-slate-700 flex items-start gap-2 pt-1">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  Bandhanika Matrimonial Services Pvt. Ltd.<br />
                  Attn: Statutory Grievance Officer<br />
                  Kolkata, West Bengal – 700001, India
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Procedure & Escalation */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-4 text-sm text-slate-700 leading-relaxed">
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Scale className="w-5 h-5 text-rose-600" />
            <span>Redressal Procedure</span>
          </h3>
          <p>
            Any Data Principal or affected applicant wishing to report an unresolved privacy concern, data misuse, or grievance regarding content removal may write to the Grievance Officer. Your communication must include:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
            <li>Your registered Bandhanika Matrimony ID or registered email address.</li>
            <li>A clear description of the grievance, along with reference ticket numbers if already logged.</li>
            <li>Supporting details or relevant timestamps.</li>
          </ul>
          <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
            For general technical assistance or login queries, please use our <Link to="/contact" className="text-rose-700 font-semibold underline">Support Desk</Link> to ensure rapid routing.
          </p>
        </div>
      </div>
    </div>
  );
};
