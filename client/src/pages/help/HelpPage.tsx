import React, { useEffect, useState } from 'react';

export const HelpPage: React.FC = () => {
  const [grievance, setGrievance] = useState<any | null>(null);
  const [category, setCategory] = useState('technical');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestName, setGuestName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetch('/api/support/grievance-officer')
      .then((res) => res.json())
      .then((data) => setGrievance(data.data || null))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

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
          guestEmail: guestEmail.trim() || undefined,
          guestName: guestName.trim() || undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error?.message || data.message || 'Submission failed');

      setMessage({
        type: 'success',
        text: `Your ticket has been submitted successfully (Ticket Number: ${data.data?.ticketNumber}). Our support team will follow up shortly.`,
      });
      setSubject('');
      setDescription('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const faqs = [
    {
      q: 'How does Bandhanika protect my phone number and email?',
      a: 'Under our DPDP Act privacy guarantee, your phone number and email address are never public. They can only be shared with accepted connections through an explicit per-field request and consent process.',
    },
    {
      q: 'Can anyone search for my profile?',
      a: 'Only registered and eligible members can discover profiles. We never allow search engines or anonymous public web crawlers to index personal matrimonial details.',
    },
    {
      q: 'How do "Hide from specific people" rules work?',
      a: 'You can silently hide your profile from specific Matrimony IDs, whole cities, or current employers. The exclusion is mutual and silent: neither side sees the other in recommendations, searches, or requests.',
    },
    {
      q: 'What is the account deletion grace period?',
      a: 'When you request deletion, your profile is hidden from all members immediately. A 30-day grace period is provided so you can cancel if you change your mind. After 30 days, all personal data is permanently purged.',
    },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">Help & Support Center</h1>
          <p className="text-sm text-gray-600 mt-1">
            Browse frequent questions, contact our support team, or reach out to our statutory Grievance Officer.
          </p>
        </div>

        {message && (
          <div
            className={`p-4 rounded-xl text-sm ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Grievance Officer Statutory Card */}
        {grievance && (
          <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-xl">⚖️</span>
              <h2 className="text-lg font-semibold text-gray-900">Statutory Grievance Officer (DPDP Act, 2023)</h2>
            </div>
            <p className="text-xs text-gray-600">
              In accordance with the Digital Personal Data Protection Act, 2023 and the Information Technology Rules, the details of our designated Grievance Officer are published below:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
              <div className="p-3 bg-neutral-50 rounded-xl">
                <div className="text-gray-500 uppercase font-semibold text-[10px]">Officer Name</div>
                <div className="font-semibold text-gray-900 text-sm mt-0.5">{grievance.name}</div>
              </div>
              <div className="p-3 bg-neutral-50 rounded-xl">
                <div className="text-gray-500 uppercase font-semibold text-[10px]">Email Address</div>
                <div className="font-semibold text-gray-900 text-sm mt-0.5">{grievance.email}</div>
              </div>
              <div className="p-3 bg-neutral-50 rounded-xl">
                <div className="text-gray-500 uppercase font-semibold text-[10px]">Acknowledgment Target</div>
                <div className="font-semibold text-gray-900 text-sm mt-0.5">Within {grievance.acknowledgementTargetHours} hours</div>
              </div>
            </div>
          </div>
        )}

        {/* FAQs */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Frequently Asked Questions</h2>
          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div key={idx} className="p-4 bg-neutral-50 rounded-xl space-y-1">
                <div className="font-medium text-sm text-gray-900">{faq.q}</div>
                <div className="text-xs text-gray-600 leading-relaxed">{faq.a}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Submit Support Ticket */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-6">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Submit a Support Inquiry</h2>
          <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Your Name</label>
                <input
                  type="text"
                  placeholder="Full name"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">Your Email</label>
                <input
                  type="email"
                  placeholder="contact@example.com"
                  value={guestEmail}
                  onChange={(e) => setGuestEmail(e.target.value)}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Inquiry Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              >
                <option value="technical">Technical Issue or Bug</option>
                <option value="verification">Profile Verification Inquiry</option>
                <option value="account">Account & Privacy Assistance</option>
                <option value="safety_grievance">Safety or Grievance Report</option>
                <option value="other">Other Inquiry</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Subject</label>
              <input
                type="text"
                required
                placeholder="Brief summary of your question..."
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
              <textarea
                required
                rows={4}
                placeholder="Please describe your question or issue in detail..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 bg-[#C81E3D] hover:bg-[#b01a35] text-white text-sm font-semibold rounded-xl shadow-sm transition disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : 'Submit Support Ticket'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
