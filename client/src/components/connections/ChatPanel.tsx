import React, { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { ProfileAvatar } from '../ui/ProfileAvatar.js';
import { HeartLoader } from '../ui/HeartLoader.js';
import {
  Send,
  X,
  CheckCheck,
  Check,
  ArrowLeft,
  ArrowDown,
  ShieldAlert,
  MoreVertical,
  Flag,
  Ban,
  Unlink,
} from 'lucide-react';

export interface ChatMessage {
  id: string;
  senderId: string;
  seqNo: number;
  body: string;
  status: string;
  readByOther: boolean;
  createdAt: string;
}

export interface ChatConversationViewProps {
  connectionId: string;
  recipientUserId?: string;
  recipientName: string;
  recipientPhotoUrl?: string | null;
  recipientBlurUrl?: string | null;
  recipientLastActiveAt?: string | null;
  myPhotoUrl?: string | null;
  myName?: string;
  onBack?: () => void;
  onClose?: () => void;
  onMessagesRead?: () => void;
  onConnectionEnded?: () => void;
}

function formatDateSeparator(iso: string): string {
  const d = new Date(iso);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((today - target) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

function formatLastSeen(iso?: string | null): string {
  if (!iso) return 'Mutual connection';
  const diffMin = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (diffMin < 5) return 'Online recently';
  if (diffMin < 60) return `Last seen ${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `Last seen ${diffHr}h ago`;
  return `Last seen ${new Date(iso).toLocaleDateString()}`;
}

export const ChatConversationView: React.FC<ChatConversationViewProps> = ({
  connectionId,
  recipientUserId,
  recipientName,
  recipientPhotoUrl,
  recipientBlurUrl,
  recipientLastActiveAt,
  myPhotoUrl,
  myName,
  onBack,
  onClose,
  onMessagesRead,
  onConnectionEnded,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const initialScrollDone = useRef(false);

  const scrollToBottom = useCallback((behavior: 'smooth' | 'auto' | 'instant' = 'smooth') => {
    bottomRef.current?.scrollIntoView({ behavior });
    setShowScrollBtn(false);
  }, []);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`/messages/${connectionId}`);
      const list = (res.data?.data?.messages || []) as ChatMessage[];
      setHasMore(Boolean(res.data?.data?.hasMore));
      setMessages(list);
      setError(null);
      if (list.some((m) => m.senderId !== user?.id && m.status !== 'READ')) {
        await api.post(`/messages/${connectionId}/read`).catch(() => {});
        onMessagesRead?.();
      }
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, [connectionId, user?.id, onMessagesRead]);

  useEffect(() => {
    initialScrollDone.current = false;
    setLoading(true);
    setMessages([]);
    fetchMessages();
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) return;
      fetchMessages();
    }, 10000);
    return () => clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    if (!loading && messages.length > 0 && !initialScrollDone.current) {
      initialScrollDone.current = true;
      scrollToBottom('auto');
    }
  }, [loading, messages.length, scrollToBottom]);

  const handleLoadEarlier = async () => {
    if (loadingEarlier || !hasMore || messages.length === 0) return;
    setLoadingEarlier(true);
    try {
      const oldestSeq = messages[0]!.seqNo;
      const res = await api.get(`/messages/${connectionId}`, { params: { beforeSeq: oldestSeq } });
      const older = (res.data?.data?.messages || []) as ChatMessage[];
      setHasMore(Boolean(res.data?.data?.hasMore));
      if (older.length > 0) {
        setMessages((prev) => [...older, ...prev]);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingEarlier(false);
    }
  };

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distanceFromBottom > 160);
  };

  const submitMessage = async () => {
    const text = input.trim();
    if (!text || sending) return;
    const tempId = `temp_${Date.now()}`;
    const optimistic: ChatMessage = {
      id: tempId,
      senderId: user?.id || '',
      seqNo: (messages[messages.length - 1]?.seqNo ?? 0) + 1,
      body: text,
      status: 'SENT',
      readByOther: false,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setInput('');
    setTimeout(() => scrollToBottom('smooth'), 20);

    setSending(true);
    setError(null);
    try {
      const res = await api.post(`/messages/${connectionId}`, { body: text });
      const created = res.data?.data as ChatMessage;
      setMessages((prev) => prev.map((m) => (m.id === tempId ? created : m)));
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      setInput(text);
      setError(err?.response?.data?.error?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const handleEndConnection = async () => {
    setMenuOpen(false);
    try {
      await api.delete(`/connections/${connectionId}`);
      setActionMsg('Connection ended.');
      onConnectionEnded?.();
    } catch {
      setError('Could not end connection.');
    }
  };

  const handleBlock = async () => {
    setMenuOpen(false);
    if (!recipientUserId) return;
    try {
      await api.post(`/blocks/${recipientUserId}`);
      setActionMsg('Member blocked.');
      onConnectionEnded?.();
    } catch {
      setError('Could not block member.');
    }
  };

  const handleReport = async () => {
    setMenuOpen(false);
    if (!recipientUserId) return;
    try {
      await api.post('/reports', {
        targetUserId: recipientUserId,
        reason: 'inappropriate_chat',
        description: 'Reported from chat conversation.',
      });
      setActionMsg('Report submitted to Trust & Safety.');
    } catch {
      setError('Could not submit report.');
    }
  };

  let lastDateLabel = '';

  return (
    <div className="flex flex-col h-full bg-[#F7F4EE]">
      {/* Header */}
      <div className="shrink-0 px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-[#FFFDF9]">
        <div className="flex items-center gap-3 min-w-0">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to conversations"
              className="md:hidden p-1.5 -ml-1 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}
          <ProfileAvatar
            src={recipientPhotoUrl}
            blurDataUrl={recipientBlurUrl}
            alt={recipientName}
            sizeClass="w-10 h-10 rounded-full shrink-0"
          />
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-slate-900 truncate">{recipientName}</h3>
            <p className="text-[11px] text-slate-500 truncate">{formatLastSeen(recipientLastActiveAt)}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 relative">
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Conversation options"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <MoreVertical className="w-4 h-4" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-10 z-20 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 text-xs">
              {recipientUserId && (
                <>
                  <button
                    type="button"
                    onClick={handleReport}
                    className="w-full px-3 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                  >
                    <Flag className="w-3.5 h-3.5 text-amber-600" /> Report Member
                  </button>
                  <button
                    type="button"
                    onClick={handleBlock}
                    className="w-full px-3 py-2 text-left text-rose-700 hover:bg-rose-50 flex items-center gap-2"
                  >
                    <Ban className="w-3.5 h-3.5" /> Block Member
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={handleEndConnection}
                className="w-full px-3 py-2 text-left text-rose-700 hover:bg-rose-50 flex items-center gap-2"
              >
                <Unlink className="w-3.5 h-3.5" /> End Connection
              </button>
            </div>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Safety Notice */}
      <div className="shrink-0 px-4 py-1.5 bg-amber-50 border-b border-amber-100 flex items-center gap-2 text-[11px] text-amber-900">
        <ShieldAlert className="w-3.5 h-3.5 text-amber-700 shrink-0" />
        <span>Never share bank details, OTPs, or send money. Contact details stay private until approved.</span>
      </div>

      {actionMsg && (
        <div className="shrink-0 px-4 py-2 bg-emerald-50 border-b border-emerald-200 text-xs font-semibold text-emerald-800">
          {actionMsg}
        </div>
      )}

      {/* Messages Body */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="relative flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5"
      >
        {hasMore && (
          <div className="text-center pb-2">
            <button
              type="button"
              onClick={handleLoadEarlier}
              disabled={loadingEarlier}
              className="px-3 py-1 rounded-full bg-white border border-slate-200 text-[11px] font-bold text-slate-600 hover:bg-slate-50 shadow-2xs"
            >
              {loadingEarlier ? 'Loading earlier...' : 'Load earlier messages'}
            </button>
          </div>
        )}

        {loading ? (
          <HeartLoader variant="section" label="Loading messages..." />
        ) : error ? (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
        ) : messages.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-8">
            Say hello to start your conversation.
          </p>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === user?.id;
            const dateLabel = formatDateSeparator(m.createdAt);
            const showDate = dateLabel !== lastDateLabel;
            lastDateLabel = dateLabel;

            return (
              <React.Fragment key={m.id}>
                {showDate && (
                  <div className="flex justify-center my-2">
                    <span className="px-3 py-0.5 rounded-full bg-white/90 border border-slate-200 text-[10px] font-bold text-slate-500 shadow-2xs">
                      {dateLabel}
                    </span>
                  </div>
                )}
                <div className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                  {!mine && (
                    <ProfileAvatar
                      src={recipientPhotoUrl}
                      blurDataUrl={recipientBlurUrl}
                      alt={recipientName}
                      sizeClass="w-6 h-6 rounded-full shrink-0"
                    />
                  )}
                  <div
                    className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs shadow-xs ${
                      mine
                        ? 'bg-[#C81E3D] text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                        mine ? 'text-rose-100' : 'text-slate-400'
                      }`}
                    >
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {mine &&
                        (m.readByOther || m.status === 'READ' ? (
                          <CheckCheck className="w-3 h-3" aria-label="Read" />
                        ) : (
                          <Check className="w-3 h-3" aria-label="Sent" />
                        ))}
                    </div>
                  </div>
                  {mine && (
                    <ProfileAvatar
                      src={myPhotoUrl}
                      alt={myName || user?.fullName || 'Me'}
                      sizeClass="w-6 h-6 rounded-full shrink-0"
                    />
                  )}
                </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {showScrollBtn && (
        <div className="relative">
          <button
            type="button"
            onClick={() => scrollToBottom('smooth')}
            className="absolute right-4 bottom-3 z-10 inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-white border border-slate-300 shadow-md text-[11px] font-bold text-slate-700 hover:bg-slate-50"
          >
            <ArrowDown className="w-3.5 h-3.5 text-[#C81E3D]" /> Scroll to latest
          </button>
        </div>
      )}

      {/* Composer */}
      <form onSubmit={handleFormSubmit} className="shrink-0 p-3 border-t border-slate-200 bg-white flex items-end gap-2">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Type a message (Enter to send, Shift+Enter for new line)..."
          maxLength={2000}
          className="flex-1 min-h-[42px] max-h-28 px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-rose-500"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#9F1239] text-white text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-45 shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};

interface ChatPanelProps {
  connectionId: string;
  recipientUserId?: string;
  recipientName: string;
  recipientPhotoUrl?: string | null;
  recipientBlurUrl?: string | null;
  onClose: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  connectionId,
  recipientUserId,
  recipientName,
  recipientPhotoUrl,
  recipientBlurUrl,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200">
        <ChatConversationView
          connectionId={connectionId}
          recipientUserId={recipientUserId}
          recipientName={recipientName}
          recipientPhotoUrl={recipientPhotoUrl}
          recipientBlurUrl={recipientBlurUrl}
          onClose={onClose}
        />
      </div>
    </div>
  );
};
