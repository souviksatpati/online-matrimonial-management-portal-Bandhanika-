import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { interactionService, ConnectionItem } from '../../services/interactionService.js';
import { ErrorRetryBanner } from '../../components/ui/ErrorRetryBanner.js';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar.js';
import { HeartLoader } from '../../components/ui/HeartLoader.js';
import { ChatPanel } from '../../components/connections/ChatPanel.js';
import { Users, Phone, Mail, ShieldAlert, Check, X, Unlink, MessageCircle } from 'lucide-react';

export const ConnectionsPage: React.FC = () => {
  const { user } = useAuth();
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tips, setTips] = useState<string[] | null>(null);
  const [activeChat, setActiveChat] = useState<ConnectionItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await interactionService.getConnections();
      setConnections(list);
    } catch {
      setError('Unable to load connections right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRequestContact = async (connId: string, field: 'phone' | 'email' | 'whatsapp') => {
    const res = await interactionService.requestContactShare(connId, field, 30);
    setTips(res.safeMeetingTips);
    load();
  };

  const handleDecide = async (reqId: string, decision: 'approve' | 'decline' | 'revoke') => {
    await interactionService.decideContactShare(reqId, decision);
    load();
  };

  const handleEnd = async (connId: string) => {
    await interactionService.endConnection(connId);
    load();
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-[#C81E3D]" />
          <span>Active Connections</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Phone numbers and emails stay hidden by default and are shared only per-field with your explicit consent.
        </p>
      </div>

      {tips && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5 text-xs text-amber-900">
          <p className="font-bold flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4 text-amber-700" /> Safe-Meeting Tips
          </p>
          <ul className="list-disc pl-5 space-y-0.5">
            {tips.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      )}

      {loading ? (
        <HeartLoader variant="section" label="Loading connections..." />
      ) : error ? (
        <ErrorRetryBanner message={error} onRetry={load} retrying={loading} />
      ) : connections.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <Users className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-slate-800">No active connections yet</p>
          <p className="text-xs text-slate-500">Accept a received interest or wait for your sent interest to be accepted.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {connections.map((conn) => {
            const incomingReqs = conn.contactRequests.filter(
              (r) => r.ownerId === user?.id && (r.status === 'PENDING' || r.status === 'APPROVED')
            );

            return (
              <div key={conn.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <ProfileAvatar
                      src={conn.profile?.mainPhotoUrl}
                      blurDataUrl={conn.profile?.mainPhotoBlurUrl}
                      alt={conn.profile?.fullName || 'Connected Applicant'}
                      sizeClass="w-14 h-14 rounded-xl"
                    />
                    <div className="min-w-0">
                      {conn.profile ? (
                        <Link
                          to={`/profiles/${conn.profile.matrimonyId}`}
                          className="text-lg font-extrabold text-slate-900 hover:text-[#C81E3D]"
                        >
                          {conn.profile.fullName} ({conn.profile.matrimonyId})
                        </Link>
                      ) : (
                        <span className="text-lg font-bold text-slate-900">Connected Applicant</span>
                      )}
                      {conn.profile && (
                        <p className="text-xs text-slate-500">
                          {conn.profile.age} yrs &middot; {[conn.profile.city, conn.profile.state].filter(Boolean).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start">
                    <button
                      type="button"
                      onClick={() => setActiveChat(conn)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C81E3D] hover:bg-[#9F1239] text-white text-xs font-bold"
                    >
                      <MessageCircle className="w-3.5 h-3.5" /> Chat
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEnd(conn.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold"
                    >
                      <Unlink className="w-3.5 h-3.5" /> End Connection
                    </button>
                  </div>
                </div>

                {/* Shared Contact Display / Request Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-xs">
                  {(['phone', 'email', 'whatsapp'] as const).map((field) => {
                    const sharedVal = conn.sharedContact[field];
                    const myReq = conn.contactRequests.find(
                      (r) => r.requesterId === user?.id && r.fieldType === field
                    );
                    const reqStatus = myReq?.status;
                    const label = field === 'phone' ? 'Phone' : field === 'email' ? 'Email' : 'WhatsApp';
                    const waDigits =
                      field === 'whatsapp' && sharedVal ? sharedVal.replace(/[^\d]/g, '') : '';

                    return (
                      <div
                        key={field}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {field === 'phone' ? (
                            <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : field === 'email' ? (
                            <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                          ) : (
                            <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-800 truncate">
                              {sharedVal || `${label} hidden`}
                            </p>
                            {!sharedVal && reqStatus && (
                              <span
                                className={`inline-block text-[10px] font-bold px-1.5 py-0.5 rounded mt-0.5 ${
                                  reqStatus === 'PENDING'
                                    ? 'bg-amber-100 text-amber-800'
                                    : reqStatus === 'DECLINED'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-slate-200 text-slate-700'
                                }`}
                              >
                                {reqStatus === 'PENDING' ? 'Requested' : reqStatus === 'DECLINED' ? 'Declined' : reqStatus}
                              </span>
                            )}
                          </div>
                        </div>

                        {sharedVal && field === 'whatsapp' && waDigits ? (
                          <a
                            href={`https://wa.me/${waDigits}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shrink-0 inline-flex items-center gap-1"
                          >
                            Chat on WhatsApp
                          </a>
                        ) : !sharedVal ? (
                          <button
                            type="button"
                            disabled={reqStatus === 'PENDING'}
                            onClick={() => handleRequestContact(conn.id, field)}
                            className="min-h-[36px] px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-[11px] shrink-0"
                          >
                            {reqStatus === 'PENDING' ? 'Requested' : `Request ${label}`}
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                </div>

                {/* Incoming Contact Share Requests */}
                {incomingReqs.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <p className="text-[11px] font-bold text-slate-500 uppercase">Contact Sharing Permissions</p>
                    {incomingReqs.map((r) => (
                      <div key={r.id} className="flex items-center justify-between bg-rose-50/50 border border-rose-100 rounded-xl px-3 py-2 text-xs">
                        <span>
                          Requested your <strong>{r.fieldType}</strong> ({r.status})
                        </span>
                        <div className="flex items-center gap-1.5">
                          {r.status === 'PENDING' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDecide(r.id, 'approve')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]"
                              >
                                <Check className="w-3 h-3" /> Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDecide(r.id, 'decline')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 text-slate-700 font-bold text-[11px]"
                              >
                                <X className="w-3 h-3" /> Decline
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDecide(r.id, 'revoke')}
                              className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold text-[11px]"
                            >
                              Revoke Access
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeChat && (
        <ChatPanel
          connectionId={activeChat.id}
          recipientName={activeChat.profile?.fullName || 'Connection'}
          recipientPhotoUrl={activeChat.profile?.mainPhotoUrl}
          recipientBlurUrl={activeChat.profile?.mainPhotoBlurUrl}
          onClose={() => setActiveChat(null)}
        />
      )}
    </div>
  );
};
