import React, { useState, useEffect } from 'react';
import { useSeoMeta } from '../../utils/useSeoMeta.js';
import { Mail, Phone, MapPin, ShieldCheck, Send, CheckCircle2 } from 'lucide-react';

export const ContactPage: React.FC = () => {
  useSeoMeta({
    title: 'Contact Us & Support',
    description: 'Get in touch with the Bandhanika team or contact our statutory Grievance Officer under the DPDP Act 2023.',
  });

  const [category, setCategory] = useState('general');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ success: boolean; ticketNumber?: string; message?: string } | null>(null);
  const [grievance, setGrievance] = useState<any>(null);

  useEffect(() => {
    fetch('/api/support/grievance-officer')
      .then((res) => res.json())
      .then((data) => setGrievance(data.data || null))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setResult(null);

    try {
      const csrfRes = await fetch('/api/auth/csrf-token', { credentials: 'include' });
      const csrfData = await csrfRes.json();

      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-csrf-token': csrfData.csrfToken || '',
        },
        credentials: 'include',
        body: JSON.stringify({
          category,
          subject,
          description,
          guestName: guestName.trim() || undefined,
          guestEmail: guestEmail.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Submission failed');

      setResult({
        success: true,
        ticketNumber: data.data?.ticketNumber,
        message: 'Your ticket has been recorded. Our team will review and reply within 24–48 hours.',
      });
      setSubject('');
      setDescription('');
    } catch (err: any) {
      setResult({
        success: false,
        message: err.message || 'Failed to submit request. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-rose-700 bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Prompt & Honest Assistance
          </span>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-slate-900">
            Contact Support
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Need help with verification, account recovery, or have a safety concern? Our customer support and trust desk are ready to assist.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Contact Form */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <h2 className="text-xl font-bold text-slate-900">Submit an Inquiry or Ticket</h2>

            {result && (
              <div
                className={`p-4 rounded-xl text-sm ${
                  result.success
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                }`}
              >
                {result.success ? (
                  <div className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">Ticket Registered: #{result.ticketNumber}</p>
                      <p className="text-xs mt-1">{result.message}</p>
                    </div>
                  </div>
                ) : (
                  <p>{result.message}</p>
                )}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Email Address *</label>
                  <input
                    type="email"
                    required
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category *</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500 bg-white"
                >
                  <option value="general">General Inquiry</option>
                  <option value="verification">Verification & Documents</option>
                  <option value="payments">Billing & Subscriptions</option>
                  <option value="safety">Trust & Safety Concern</option>
                  <option value="privacy">Privacy & DPDP Rights</option>
                  <option value="technical">Technical Glitch</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subject *</label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Summary of your inquiry"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description *</label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Provide helpful context so we can assist you quickly..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-3 bg-[#C81E3D] hover:bg-[#b01633] text-white text-sm font-bold rounded-xl transition shadow disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : 'Submit Support Ticket'}</span>
              </button>
            </form>
          </div>

          {/* Grievance & Office Details */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-rose-600" />
                <span>Grievance Officer (DPDP)</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Appointed pursuant to Section 10(5) of the Digital Personal Data Protection Act, 2023.
              </p>
              {grievance ? (
                <div className="text-xs space-y-2 pt-2 border-t border-slate-100 text-slate-700">
                  <p><strong>Name:</strong> {grievance.name}</p>
                  <p><strong>Title:</strong> {grievance.title}</p>
                  <p className="flex items-center gap-1.5 text-rose-700 font-semibold">
                    <Mail className="w-3.5 h-3.5" />
                    <a href={`mailto:${grievance.email}`}>{grievance.email}</a>
                  </p>
                  <p><strong>Response Time:</strong> {grievance.resolutionTimeframe}</p>
                </div>
              ) : (
                <div className="text-xs space-y-2 pt-2 border-t border-slate-100 text-slate-700">
                  <p><strong>Officer:</strong> Grievance Officer, Bandhanika Trust & Safety</p>
                  <p className="flex items-center gap-1.5 text-rose-700 font-semibold">
                    <Mail className="w-3.5 h-3.5" />
                    <span>grievance@bandhanika.com</span>
                  </p>
                  <p><strong>Resolution SLA:</strong> Acknowledged within 24h, resolved within 7 days</p>
                </div>
              )}
            </div>

            <div className="bg-slate-900 text-slate-200 rounded-2xl p-6 border border-slate-800 shadow-sm space-y-3">
              <h3 className="font-bold text-white text-sm">Registered Operations</h3>
              <p className="text-xs text-slate-400 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>Bandhanika Matrimonial Services Pvt. Ltd.<br />Kolkata, West Bengal, India</span>
              </p>
              <p className="text-xs text-slate-400 flex items-center gap-2 pt-2 border-t border-slate-800">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Operating hours: Mon–Fri, 9:30 AM – 6:30 PM IST</span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
