import React, { useEffect, useState, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { interactionService, ConnectionItem } from '../../services/interactionService.js';
import { api } from '../../services/api.js';
import { Users, Phone, Mail, ShieldAlert, Check, X, Unlink, MessageCircle, Send, User } from 'lucide-react';

interface ChatMessage {
  id: string;
  senderId: string;
  isMine: boolean;
  seqNo: number;
  messageType: string;
  body: string;
  status: string;
  createdAt: string;
}

interface ConversationSummary {
  connectionId: string;
  unreadCount: number;
}

export const ConnectionsPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [connections, setConnections] = useState<ConnectionItem[]>([]);
  const [unreadMap, setUnreadMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [tips, setTips] = useState<string[] | null>(null);

  const [activeChatConnId, setActiveChatConnId] = useState<string | null>(
    () => searchParams.get('chat')
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, convs] = await Promise.all([
        interactionService.getConnections(),
        api
          .get('/chat/conversations')
          .then((r) => (r.data?.data || []) as ConversationSummary[])
          .catch(() => [] as ConversationSummary[]),
      ]);
      setConnections(list);
      const map: Record<string, number> = {};
      convs.forEach((c) => {
        map[c.connectionId] = c.unreadCount || 0;
      });
      setUnreadMap(map);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const loadMessages = useCallback(async (connId: string, silent = false) => {
    if (!silent) setChatLoading(true);
    setChatError(null);
    try {
      const res = await api.get(`/chat/connections/${connId}/messages`);
      setMessages(res.data?.data?.messages || []);
      setUnreadMap((prev) => ({ ...prev, [connId]: 0 }));
    } catch (err: any) {
      if (!silent) {
        setChatError(err?.response?.data?.error?.message || 'Unable to load chat messages.');
      }
    } finally {
      if (!silent) setChatLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeChatConnId) return;
    loadMessages(activeChatConnId, false);
    const interval = setInterval(() => {
      loadMessages(activeChatConnId, true);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeChatConnId, loadMessages]);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChatConnId || !chatInput.trim() || sendingMsg) return;
    setSendingMsg(true);
    setChatError(null);
    try {
      const res = await api.post(`/chat/connections/${activeChatConnId}/messages`, {
        body: chatInput.trim(),
      });
      if (res.data?.data) {
        setMessages((prev) => [...prev, res.data.data]);
        setChatInput('');
      }
    } catch (err: any) {
      setChatError(err?.response?.data?.error?.message || 'Failed to send message.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleRequestContact = async (connId: string, field: 'phone' | 'email') => {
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
    if (activeChatConnId === connId) setActiveChatConnId(null);
    load();
  };

  const activeConnection = connections.find((c) => c.id === activeChatConnId);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Users className="w-6 h-6 text-[#C81E3D]" />
          <span>Active Connections &amp; Chat</span>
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
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-32 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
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
            const unread = unreadMap[conn.id] || 0;
            const isChatOpen = activeChatConnId === conn.id;

            return (
              <div key={conn.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-rose-50 border border-slate-200 shrink-0 flex items-center justify-center">
                      {conn.profile?.mainPhotoUrl ? (
                        <img
                          src={conn.profile.mainPhotoUrl}
                          alt={conn.profile.fullName}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <User className="w-6 h-6 text-rose-300" />
                      )}
                    </div>
                    <div>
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

                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setActiveChatConnId(isChatOpen ? null : conn.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs font-bold relative"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>{isChatOpen ? 'Close Chat' : 'Chat'}</span>
                      {unread > 0 && (
                        <span className="ml-1 px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-900 text-[10px] font-extrabold">
                          {unread}
                        </span>
                      )}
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

                {/* Inline Chat Panel */}
                {isChatOpen && activeConnection && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                    <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800">
                        Chat with {activeConnection.profile?.fullName || 'Connection'}
                      </span>
                      <span className="text-[11px] text-slate-400">Updates every 4s</span>
                    </div>

                    <div className="h-64 overflow-y-auto p-4 space-y-2.5">
                      {chatLoading ? (
                        <p className="text-xs text-slate-400 text-center py-8">Loading messages...</p>
                      ) : messages.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-8">
                          No messages yet. Say hello to start the conversation!
                        </p>
                      ) : (
                        messages.map((m) => (
                          <div
                            key={m.id}
                            className={`flex flex-col ${m.isMine ? 'items-end' : 'items-start'}`}
                          >
                            <div
                              className={`max-w-[78%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed ${
                                m.isMine
                                  ? 'bg-[#C81E3D] text-white rounded-br-xs'
                                  : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                              }`}
                            >
                              {m.body}
                            </div>
                            <span className="text-[10px] text-slate-400 mt-0.5 px-1">
                              {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              {m.isMine ? ` · ${m.status === 'READ' ? 'Read' : 'Sent'}` : ''}
                            </span>
                          </div>
                        ))
                      )}
                      <div ref={chatBottomRef} />
                    </div>

                    {chatError && (
                      <div className="px-4 py-1.5 bg-rose-50 border-t border-rose-200 text-xs text-rose-700 font-medium">
                        {chatError}
                      </div>
                    )}

                    <form onSubmit={handleSendMessage} className="p-2.5 bg-white border-t border-slate-200 flex gap-2">
                      <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        placeholder="Type a polite message..."
                        maxLength={2000}
                        className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                      />
                      <button
                        type="submit"
                        disabled={sendingMsg || !chatInput.trim()}
                        className="px-4 py-2 rounded-lg bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send</span>
                      </button>
                    </form>
                  </div>
                )}

                {/* Shared Contact Display / Request Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-500" />
                      <span>{conn.sharedContact.phone || 'Phone hidden (Private)'}</span>
                    </div>
                    {!conn.sharedContact.phone && (
                      <button
                        type="button"
                        onClick={() => handleRequestContact(conn.id, 'phone')}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-xs shrink-0"
                      >
                        Request Phone
                      </button>
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                      <span className="truncate">{conn.sharedContact.email || 'Email hidden (Private)'}</span>
                    </div>
                    {!conn.sharedContact.email && (
                      <button
                        type="button"
                        onClick={() => handleRequestContact(conn.id, 'email')}
                        className="min-h-[44px] px-3 py-1.5 rounded-lg bg-slate-900 text-white font-bold text-xs shrink-0"
                      >
                        Request Email
                      </button>
                    )}
                  </div>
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
    </div>
  );
};
