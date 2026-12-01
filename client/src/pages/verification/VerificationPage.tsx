import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock3, ShieldCheck, Upload, XCircle } from 'lucide-react';
import { Alert } from '../../components/ui/Alert.js';
import {
  VerificationRequest,
  VerificationStatus,
  verificationService,
} from '../../services/verificationService.js';

const LEVELS = [
  { level: 1, title: 'Contact verified', detail: 'Verify your email and mobile number.' },
  { level: 2, title: 'Photo verified', detail: 'Submit a current selfie for a manual photo match.' },
  { level: 3, title: 'ID verified', detail: 'Optional; submit document type for a consent-based review.' },
  { level: 4, title: 'Work email verified (later)', detail: 'This verification level is not available yet.' },
];

function getErrorMessage(error: unknown): string {
  const response = (error as { response?: { data?: { error?: { message?: string } } } })?.response;
  return response?.data?.error?.message || 'Something went wrong. Please try again.';
}

export const VerificationPage: React.FC = () => {
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const [photoConsent, setPhotoConsent] = useState(false);
  const [documentType, setDocumentType] = useState('passport');
  const [idConsent, setIdConsent] = useState(false);
  const [appealText, setAppealText] = useState<Record<string, string>>({});
  const [newMobile, setNewMobile] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');
  const [mobileChangeStarted, setMobileChangeStarted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const refresh = async () => {
    setStatus(await verificationService.getStatus());
  };

  useEffect(() => {
    void refresh()
      .catch((error: unknown) => setNotice({ type: 'error', text: getErrorMessage(error) }))
      .finally(() => setLoading(false));
  }, []);

  const runAction = async (action: () => Promise<void>, successText: string) => {
    setSaving(true);
    setNotice(null);
    try {
      await action();
      await refresh();
      setNotice({ type: 'success', text: successText });
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error) });
    } finally {
      setSaving(false);
    }
  };

  const submitSelfie = () => {
    if (!selfie) {
      setNotice({ type: 'error', text: 'Choose a selfie image first.' });
      return;
    }
    if (!photoConsent) {
      setNotice({ type: 'error', text: 'Confirm consent before submitting your selfie.' });
      return;
    }
    void runAction(async () => {
      await verificationService.submitSelfie(selfie, true);
      setSelfie(null);
      setPhotoConsent(false);
    }, 'Your selfie was submitted for review.');
  };

  const submitIdRequest = () => {
    if (!idConsent) {
      setNotice({ type: 'error', text: 'Confirm consent before requesting optional ID verification.' });
      return;
    }
    void runAction(async () => {
      await verificationService.submitId(documentType);
      setIdConsent(false);
    }, 'Your ID verification request is waiting for review. No document image or ID number was stored.');
  };

  const appeal = (request: VerificationRequest) => {
    const message = appealText[request.id]?.trim() || '';
    if (message.length < 10) {
      setNotice({ type: 'error', text: 'Please enter at least 10 characters for your appeal.' });
      return;
    }
    void runAction(async () => {
      await verificationService.appeal(request.id, message);
      setAppealText((previous) => ({ ...previous, [request.id]: '' }));
    }, 'Your appeal was submitted.');
  };

  const startMobileChange = () => {
    void runAction(async () => {
      const result = await verificationService.startMobileChange(newMobile);
      setMobileChangeStarted(true);
      setDevOtp(result.devOtp || null);
    }, 'A verification code was sent to your new mobile number.');
  };

  const confirmMobileChange = () => {
    void runAction(async () => {
      await verificationService.confirmMobileChange(mobileOtp);
      setMobileChangeStarted(false);
      setNewMobile('');
      setMobileOtp('');
      setDevOtp(null);
    }, 'Mobile number verified. Other verification levels now need to be earned again.');
  };

  if (loading) {
    return <div className="mx-auto max-w-4xl px-4 py-12 text-center text-sm text-slate-500">Loading verification status…</div>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <header>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
          <ShieldCheck className="h-6 w-6 text-rose-600" />
          Verification
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Each badge names only the check that was completed. Verification is not a background check.
        </p>
      </header>

      {notice && <Alert type={notice.type} message={notice.text} />}

      {status && (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Your earned badges</h2>
                <p className="mt-1 text-xs text-slate-500">Current level: {status.level}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {status.badges.length ? status.badges.map((badge) => (
                  <span key={badge} className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {badge}
                  </span>
                )) : <span className="text-xs text-slate-500">No verification badge earned yet.</span>}
              </div>
            </div>
          </section>

          <section className="grid gap-3 sm:grid-cols-2">
            {LEVELS.map((item) => {
              const earned = status.level >= item.level && item.level < 4;
              return (
                <div key={item.level} className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center gap-2">
                    {earned ? <CheckCircle2 className="h-5 w-5 text-emerald-600" /> : <Clock3 className="h-5 w-5 text-slate-400" />}
                    <h3 className="text-sm font-bold text-slate-900">Level {item.level}: {item.title}</h3>
                  </div>
                  <p className="mt-2 text-xs text-slate-600">{item.detail}</p>
                </div>
              );
            })}
          </section>

          <section className="grid gap-5 md:grid-cols-2">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">Level 2: Photo verification</h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Upload a recent photo of yourself. It is stored privately for the verification reviewer and deleted after the configured retention period.
              </p>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setSelfie(event.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-rose-50 file:px-3 file:py-2 file:font-semibold file:text-rose-700"
              />
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={photoConsent} onChange={(event) => setPhotoConsent(event.target.checked)} className="mt-0.5 accent-rose-700" />
                <span>I consent to this photo being used for verification and retained only under the stated privacy schedule.</span>
              </label>
              <button
                type="button"
                disabled={saving || !selfie || !photoConsent}
                onClick={submitSelfie}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                <Upload className="h-4 w-4" /> Submit selfie
              </button>
            </div>

            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">Level 3: Optional ID verification</h2>
              <p className="text-xs leading-relaxed text-slate-600">
                Select a document type for a consent-based review. Do not upload a document or enter an ID number here; document images and Aadhaar numbers are not stored.
              </p>
              <label className="block text-xs font-semibold text-slate-700">
                Document type
                <select
                  value={documentType}
                  onChange={(event) => setDocumentType(event.target.value)}
                  className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="passport">Passport</option>
                  <option value="voter_id">Voter ID</option>
                  <option value="driving_licence">Driving licence</option>
                  <option value="aadhaar">Aadhaar (type only; never enter a number)</option>
                </select>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={idConsent} onChange={(event) => setIdConsent(event.target.checked)} className="mt-0.5 accent-rose-700" />
                <span>I freely consent to optional verification of the selected document type. No ID image or ID number will be collected here.</span>
              </label>
              <button
                type="button"
                disabled={saving || !idConsent}
                onClick={submitIdRequest}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
              >
                Request ID verification
              </button>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">Request history</h2>
            {status.requests.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No photo or ID requests yet.</p>
            ) : (
              <div className="mt-3 divide-y divide-slate-100">
                {status.requests.map((request) => (
                  <div key={request.id} className="space-y-2 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-semibold text-slate-800">
                        Level {request.level} {request.level === 2 ? 'Photo' : 'ID'} verification
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                        {request.status === 'REJECTED' ? <XCircle className="h-4 w-4 text-rose-600" /> : <Clock3 className="h-4 w-4" />}
                        {request.status}
                      </span>
                    </div>
                    {request.decisionReason && <p className="text-xs text-slate-600">{request.decisionReason}</p>}
                    {request.expiresAt && (
                      <p className="text-xs text-slate-500">Re-verification due {new Date(request.expiresAt).toLocaleDateString()}.</p>
                    )}
                    {request.status === 'REJECTED' && !request.appealedAt && (
                      <div className="space-y-2">
                        <textarea
                          value={appealText[request.id] || ''}
                          onChange={(event) => setAppealText((previous) => ({ ...previous, [request.id]: event.target.value.slice(0, 1000) }))}
                          maxLength={1000}
                          rows={2}
                          placeholder="Tell us why you want this decision reviewed."
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                        />
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => appeal(request)}
                          className="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 disabled:opacity-50"
                        >
                          Submit appeal
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-slate-900">Change mobile number</h2>
            <p className="text-xs text-slate-600">
              Confirming a new mobile number expires higher verification levels so they can be earned again.
            </p>
            {!mobileChangeStarted ? (
              <div className="flex flex-wrap gap-2">
                <input
                  value={newMobile}
                  onChange={(event) => setNewMobile(event.target.value)}
                  placeholder="+919876543210"
                  className="min-w-60 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={saving || !newMobile}
                  onClick={startMobileChange}
                  className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Send code
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {devOtp && <p className="text-xs font-semibold text-amber-700">Development OTP: {devOtp}</p>}
                <div className="flex flex-wrap gap-2">
                  <input
                    value={mobileOtp}
                    onChange={(event) => setMobileOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6-digit code"
                    className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    disabled={saving || mobileOtp.length !== 6}
                    onClick={confirmMobileChange}
                    className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                  >
                    Confirm mobile
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
