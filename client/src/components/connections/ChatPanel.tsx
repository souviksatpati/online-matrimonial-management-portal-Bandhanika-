import React, { useEffect, useRef, useState, useCallback } from 'react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { ProfileAvatar } from '../ui/ProfileAvatar.js';
import { Send, X, CheckCheck, Check } from 'lucide-react';

interface ChatMessage {
  id: string;
  senderId: string;
  seqNo: number;
  body: string;
  status: string;
  readByOther: boolean;
  createdAt: string;
}

interface ChatPanelProps {
  connectionId: string;
  recipientName: string;
  recipientPhotoUrl?: string | null;
  recipientBlurUrl?: string | null;
  onClose: () => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  connectionId,
  recipientName,
  recipientPhotoUrl,
  recipientBlurUrl,
  onClose,
}) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await api.get(`/messages/${connectionId}`);
      const list = (res.data?.data?.messages || []) as ChatMessage[];
      setMessages(list);
      setError(null);
      if (list.some((m) => m.senderId !== user?.id && m.status !== 'READ')) {
        await api.post(`/messages/${connectionId}/read`).catch(() => {});
      }
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, [connectionId, user?.id]);

  useEffect(() => {
    fetchMessages();
    const timer = setInterval(fetchMessages, 3500); // Polling fallback (works on both Render & serverless)
    return () => clearInterval(timer);
  }, [fetchMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    setError(null);
    try {
      const res = await api.post(`/messages/${connectionId}`, { body: text });
      const created = res.data?.data as ChatMessage;
      setMessages((prev) => [...prev, created]);
      setInput('');
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Failed to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-slate-200">
        {/* Header */}
        <div className="shrink-0 px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-[#FFFDF9]">
          <div className="flex items-center gap-3 min-w-0">
            <ProfileAvatar
              src={recipientPhotoUrl}
              blurDataUrl={recipientBlurUrl}
              alt={recipientName}
              sizeClass="w-10 h-10 rounded-full"
            />
            <div className="min-w-0">
              <h3 className="text-sm font-extrabold text-slate-900 truncate">{recipientName}</h3>
              <p className="text-[11px] text-slate-500">Mutual connection chat</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-2.5 bg-slate-50">
          {loading ? (
            <p className="text-xs text-slate-500 text-center py-8">Loading messages...</p>
          ) : error ? (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">{error}</div>
          ) : messages.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-8">
              Say hello to start your conversation.
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.senderId === user?.id;
              return (
                <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-xs shadow-xs ${
                      mine
                        ? 'bg-[#C81E3D] text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                    <div
                      className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
                        mine ? 'text-rose-100' : 'text-slate-400'
                      }`}
                    >
                      <span>
                        {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {mine && (
                        m.readByOther || m.status === 'READ' ? (
                          <CheckCheck className="w-3 h-3" aria-label="Read" />
                        ) : (
                          <Check className="w-3 h-3" aria-label="Sent" />
                        )
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form onSubmit={handleSend} className="shrink-0 p-3 border-t border-slate-200 bg-white flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Write a respectful message..."
            maxLength={2000}
            className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#9F1239] text-white text-sm font-bold inline-flex items-center gap-1.5 disabled:opacity-45"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
