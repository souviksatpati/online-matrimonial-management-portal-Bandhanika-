import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/adminService.js';

interface VerificationRequest {
  id: string;
  level: number;
  status: string;
  documentType: string | null;
  matchResult: string | null;
  appealText: string | null;
  createdAt: string;
  user: { id: string; matrimonyId: string; fullName: string };
}

interface VerificationDetails extends VerificationRequest {
  selfieUrl: string | null;
}

export const AdminVerificationPage: React.FC = () => {
  const [requests, setRequests] = useState<VerificationRequest[]>([]);
  const [selected, setSelected] = useState<VerificationDetails | null>(null);
  const [matchResult, setMatchResult] = useState<'matched' | 'not_matched'>('matched');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadQueue = async () => {
    setLoading(true);
    setError(null);
    try {
      setRequests(await adminService.getVerificationQueue());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not load the queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadQueue();
  }, []);

  const openRequest = async (requestId: string) => {
    setError(null);
    setMessage(null);
    try {
      const details = await adminService.getVerificationDetails(requestId);
      setSelected(details);
      setMatchResult(details.matchResult === 'not_matched' ? 'not_matched' : 'matched');
      setReason('');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not load request details.');
    }
  };

  const review = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!selected || saving) return;
    setSaving(true);
    setError(null);
    try {
      await adminService.reviewVerification(selected.id, decision, matchResult, reason.trim() || undefined);
      setMessage(`Verification request ${decision.toLowerCase()}.`);
      setSelected(null);
      await loadQueue();
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Could not save the review.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-xl font-bold text-white">Verification Queue</h2>
        <p className="mt-1 text-xs text-slate-400">
          Review selfie matches and ID-verification results. Government-ID images are never stored.
        </p>
      </header>

      {error && <div role="alert" className="rounded-lg border border-rose-800 bg-rose-950 p-3 text-sm text-rose-200">{error}</div>}
      {message && <div role="status" className="rounded-lg border border-emerald-800 bg-emerald-950 p-3 text-sm text-emerald-200">{message}</div>}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <h3 className="border-b border-slate-800 px-4 py-3 text-sm font-bold text-slate-100">
            Requests waiting for review
          </h3>
          {loading ? (
            <p className="p-5 text-sm text-slate-400">Loading verification requests…</p>
          ) : requests.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">No verification requests are waiting.</p>
          ) : (
            <ul className="divide-y divide-slate-800">
              {requests.map((request) => (
                <li key={request.id}>
                  <button
                    type="button"
                    onClick={() => void openRequest(request.id)}
                    className={`w-full px-4 py-3 text-left hover:bg-slate-800 ${
                      selected?.id === request.id ? 'bg-slate-800' : ''
                    }`}
                  >
                    <span className="block text-sm font-semibold text-slate-100">
                      {request.user.fullName} · Level {request.level}
                    </span>
                    <span className="mt-1 block text-xs text-slate-400">
                      {request.user.matrimonyId} · {request.status} · {new Date(request.createdAt).toLocaleDateString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900 p-5">
          {!selected ? (
            <p className="text-sm text-slate-400">Choose a request to review.</p>
          ) : (
            <>
              <div>
                <h3 className="text-lg font-bold text-white">{selected.user.fullName}</h3>
                <p className="text-xs text-slate-400">
                  {selected.user.matrimonyId} · Level {selected.level} · {selected.status}
                </p>
              </div>
              {selected.level === 2 ? (
                selected.selfieUrl ? (
                  <img
                    src={selected.selfieUrl}
                    alt="Private selfie verification submission"
                    className="max-h-96 rounded-lg border border-slate-700 object-contain"
                  />
                ) : (
                  <p className="rounded-lg bg-slate-800 p-4 text-sm text-slate-300">
                    The private selfie has expired or was deleted.
                  </p>
                )
              ) : (
                <div className="rounded-lg bg-slate-800 p-4 text-sm text-slate-300">
                  Document type: <strong>{selected.documentType || 'Not provided'}</strong>
                  <p className="mt-2 text-xs text-slate-400">
                    The applicant did not upload an ID image. Verify through the configured consent-based provider;
                    never request or record an Aadhaar number.
                  </p>
                </div>
              )}
              {selected.appealText && (
                <div className="rounded-lg border border-amber-800 bg-amber-950/40 p-3">
                  <h4 className="text-xs font-bold uppercase text-amber-200">Applicant appeal</h4>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-amber-100">{selected.appealText}</p>
                </div>
              )}
              <label className="block text-xs font-semibold text-slate-300">
                Match result
                <select
                  value={matchResult}
                  onChange={(event) => setMatchResult(event.target.value as 'matched' | 'not_matched')}
                  className="mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                >
                  <option value="matched">Details matched</option>
                  <option value="not_matched">Details did not match</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-300">
                Decision note (optional)
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value.slice(0, 500))}
                  maxLength={500}
                  rows={3}
                  className="mt-1 block w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void review('APPROVED')}
                  className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Approve verification
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void review('REJECTED')}
                  className="rounded-lg bg-rose-800 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  Reject
                </button>
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
};
