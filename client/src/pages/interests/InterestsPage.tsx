import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { interactionService, InterestItem, InterestLimits } from '../../services/interactionService.js';
import { discoveryService } from '../../services/discoveryService.js';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar.js';
import { ErrorRetryBanner } from '../../components/ui/ErrorRetryBanner.js';
import { HeartLoader } from '../../components/ui/HeartLoader.js';
import { HeartHandshake, Check, X, RotateCcw, Clock, Send } from 'lucide-react';

export const InterestsPage: React.FC = () => {
  const [direction, setDirection] = useState<'received' | 'sent'>('received');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [items, setItems] = useState<InterestItem[]>([]);
  const [limits, setLimits] = useState<InterestLimits | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [manualId, setManualId] = useState('');
  const [manualNote, setManualNote] = useState('');
  const [manualSending, setManualSending] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, lim] = await Promise.all([
        interactionService.getInterests(direction, statusFilter),
        interactionService.getLimits().catch(() => null),
      ]);
      setItems(list);
      setLimits(lim);
    } catch {
      setError('Unable to load interests right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [direction, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAccept = async (id: string) => {
    const prev = items;
    setItems((cur) => cur.map((x) => (x.id === id ? { ...x, status: 'ACCEPTED' } : x)));
    setBanner('Interest accepted! You are now connected. Contact details remain private until shared.');
    try {
      await interactionService.acceptInterest(id);
      load();
    } catch {
      setItems(prev);
      setBanner(null);
      setError('Could not accept interest. Please try again.');
    }
  };

  const handleDecline = async (id: string, quiet: boolean) => {
    const prev = items;
    setItems((cur) => cur.map((x) => (x.id === id ? { ...x, status: 'DECLINED' } : x)));
    setBanner(quiet ? 'Interest quietly declined.' : 'Interest declined with neutral notice.');
    try {
      await interactionService.declineInterest(id, quiet);
      load();
    } catch {
      setItems(prev);
      setBanner(null);
      setError('Could not decline interest. Please try again.');
    }
  };

  const handleWithdraw = async (id: string) => {
    const prev = items;
    setItems((cur) => cur.map((x) => (x.id === id ? { ...x, status: 'WITHDRAWN' } : x)));
    setBanner('Interest withdrawn.');
    try {
      await interactionService.withdrawInterest(id);
      load();
    } catch {
      setItems(prev);
      setBanner(null);
      setError('Could not withdraw interest. Please try again.');
    }
  };

  const handleManualSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = manualId.trim().toUpperCase();
    if (!cleanId) return;
    setManualSending(true);
    setManualError(null);
    try {
      const target = await discoveryService.lookupByMatrimonyId(cleanId);
      await interactionService.sendInterest(target.userId, manualNote.trim() || undefined);
      setBanner(`Connection request sent to ${target.fullName} (${cleanId})!`);
      setManualId('');
      setManualNote('');
      setDirection('sent');
      load();
    } catch (err: any) {
      setManualError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Could not find that Matrimony ID or send the request.'
      );
    } finally {
      setManualSending(false);
    }
  };

  const statuses = ['ALL', 'PENDING', 'ACCEPTED', 'DECLINED', 'WITHDRAWN', 'EXPIRED'];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <HeartHandshake className="w-6 h-6 text-[#C81E3D]" />
            <span>Interests</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Pending requests expire after 30 days. Chat opens only after mutual acceptance.
          </p>
        </div>

        {limits && (
          <div className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 shadow-xs">
            Daily: <span className="text-[#C81E3D] font-bold">{limits.dailyUsed}/{limits.dailyLimit}</span> &middot;
            Pending: <span className="text-slate-900 font-bold">{limits.pendingUsed}/{limits.pendingLimit}</span>
          </div>
        )}
      </div>

      {banner && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
          {banner}
        </div>
      )}

      {/* Manual Connection Request Section */}
      <form
        onSubmit={handleManualSend}
        className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <h2 className="text-sm font-bold text-slate-900">Send Connection Request Manually</h2>
          <span className="text-[11px] text-slate-500">
            Enter a member&apos;s Matrimony ID (e.g. BNKDEM01) and an optional note
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr_auto] gap-2.5">
          <input
            type="text"
            value={manualId}
            onChange={(e) => setManualId(e.target.value)}
            placeholder="Matrimony ID *"
            required
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <input
            type="text"
            value={manualNote}
            onChange={(e) => setManualNote(e.target.value)}
            placeholder="Optional short message (e.g. Namaste, would love to connect)"
            maxLength={300}
            className="px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <button
            type="submit"
            disabled={manualSending || !manualId.trim()}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{manualSending ? 'Sending...' : 'Send Request'}</span>
          </button>
        </div>
        {manualError && <p className="text-xs font-semibold text-rose-600">{manualError}</p>}
      </form>

      {/* Direction Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setDirection('received')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
            direction === 'received' ? 'bg-[#C81E3D] text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Received
        </button>
        <button
          type="button"
          onClick={() => setDirection('sent')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
            direction === 'sent' ? 'bg-[#C81E3D] text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Sent
        </button>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {statuses.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition ${
              statusFilter === st
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <HeartLoader variant="section" label="Loading interests..." />
      ) : error ? (
        <ErrorRetryBanner message={error} onRetry={load} retrying={loading} />
      ) : items.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <Clock className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-slate-800">No {direction} interests in this status</p>
          <p className="text-xs text-slate-500">Explore Matches or Search to connect with compatible profiles.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs"
            >
              <div className="flex items-start gap-3.5 text-left min-w-0">
                <ProfileAvatar
                  src={item.profile?.mainPhotoUrl}
                  blurDataUrl={item.profile?.mainPhotoBlurUrl}
                  alt={item.profile?.fullName || 'Applicant'}
                  sizeClass="w-14 h-14 rounded-xl"
                />
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {item.profile ? (
                      <Link
                        to={`/profiles/${item.profile.matrimonyId}`}
                        className="text-base font-extrabold text-slate-900 hover:text-[#C81E3D]"
                      >
                        {item.profile.fullName} ({item.profile.matrimonyId})
                      </Link>
                    ) : (
                      <span className="text-base font-bold text-slate-700">Applicant</span>
                    )}
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                      {item.status}
                    </span>
                  </div>
                  {item.profile && (
                    <p className="text-xs text-slate-500">
                      {item.profile.age} yrs &middot; {[item.profile.city, item.profile.state].filter(Boolean).join(', ')}
                    </p>
                  )}
                  {item.note && (
                    <p className="text-xs text-slate-700 bg-rose-50/60 border border-rose-100 rounded-lg px-3 py-1.5 mt-1">
                      &ldquo;{item.note}&rdquo;
                    </p>
                  )}
                </div>
              </div>

              {item.status === 'PENDING' && (
                <div className="flex flex-wrap items-center gap-2">
                  {direction === 'received' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleAccept(item.id)}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecline(item.id, false)}
                        className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold"
                      >
                        <X className="w-3.5 h-3.5" /> Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecline(item.id, true)}
                        className="px-3 py-2 rounded-xl text-slate-500 hover:bg-slate-100 text-xs font-semibold"
                        title="Decline without notifying sender"
                      >
                        Quiet Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => setBanner('Saved for later. This interest remains pending until you respond.')}
                        className="px-3 py-2 rounded-xl text-slate-600 hover:bg-slate-100 text-xs font-semibold"
                      >
                        Reply later
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleWithdraw(item.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Withdraw
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
