import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { profileService } from '../../features/profile/profileService.js';
import { ProfileAvatar } from '../../components/ui/ProfileAvatar.js';
import { ChatConversationView } from '../../components/connections/ChatPanel.js';
import { ErrorRetryBanner } from '../../components/ui/ErrorRetryBanner.js';
import { HeartLoader } from '../../components/ui/HeartLoader.js';
import { MessageCircle, Search, Users } from 'lucide-react';

interface ConversationItem {
  connectionId: string;
  conversationId: string | null;
  otherUser: {
    userId: string;
    fullName: string;
    matrimonyId: string;
    age: number | null;
    city: string | null;
    mainPhotoUrl: string | null;
    mainPhotoBlurUrl: string | null;
    lastActiveAt: string | null;
  };
  lastMessage: {
    id: string;
    body: string;
    senderId: string;
    createdAt: string;
  } | null;
  unreadCount: number;
}

export const MessagesPage: React.FC = () => {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('connectionId') || '';

  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [myPhotoUrl, setMyPhotoUrl] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get('/messages/conversations');
      const list = (res.data?.data || []) as ConversationItem[];
      setConversations(list);
      setError(null);
    } catch {
      setError('Unable to load your conversations. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConversations();
    const timer = setInterval(loadConversations, selectedId ? 5000 : 15000);
    return () => clearInterval(timer);
  }, [loadConversations, selectedId]);

  useEffect(() => {
    if (!user?.id) return;
    profileService
      .getProfile(user.id)
      .then((d) => {
        if (!d) return;
        const main = d.photos?.find((p) => p.isMain) || d.photos?.[0];
        if (main) setMyPhotoUrl(main.thumbnailUrl || main.dataUrl || null);
      })
      .catch(() => {});
  }, [user?.id]);

  // Auto-select first conversation on desktop if none selected
  useEffect(() => {
    if (!selectedId && conversations.length > 0 && typeof window !== 'undefined' && window.innerWidth >= 768) {
      setSearchParams({ connectionId: conversations[0]!.connectionId }, { replace: true });
    }
  }, [selectedId, conversations, setSearchParams]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.otherUser.fullName.toLowerCase().includes(q) ||
        c.otherUser.matrimonyId.toLowerCase().includes(q)
    );
  }, [conversations, query]);

  const activeConv = conversations.find((c) => c.connectionId === selectedId) || null;

  return (
    <div className="max-w-6xl mx-auto px-0 sm:px-6 lg:px-8 py-0 sm:py-6 h-[calc(100dvh-68px)] flex flex-col">
      {error && !loading ? (
        <div className="p-4">
          <ErrorRetryBanner message={error} onRetry={loadConversations} />
        </div>
      ) : (
        <div className="flex-1 min-h-0 bg-white sm:rounded-3xl sm:border sm:border-slate-200 shadow-xs overflow-hidden flex">
          {/* Left Column: Conversation List */}
          <aside
            className={`${
              selectedId ? 'hidden md:flex' : 'flex'
            } w-full md:w-80 lg:w-96 flex-col border-r border-slate-200 bg-[#FFFDF9]`}
          >
            <div className="p-4 border-b border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-[#C81E3D]" />
                  <span>Messages</span>
                </h1>
                <Link to="/connections" className="text-xs font-bold text-[#C81E3D] hover:underline">
                  Connections
                </Link>
              </div>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                />
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <HeartLoader variant="section" label="Loading conversations..." />
              ) : filtered.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Users className="w-7 h-7 text-slate-300 mx-auto" />
                  <p className="text-sm font-bold text-slate-800">No conversations yet</p>
                  <p className="text-xs text-slate-500">
                    Accept an interest in Interests or Connections to start chatting.
                  </p>
                </div>
              ) : (
                filtered.map((c) => {
                  const isActive = c.connectionId === selectedId;
                  return (
                    <button
                      key={c.connectionId}
                      type="button"
                      onClick={() => setSearchParams({ connectionId: c.connectionId })}
                      className={`w-full px-4 py-3 flex items-center gap-3 text-left transition ${
                        isActive ? 'bg-rose-50/90 border-l-4 border-[#C81E3D]' : 'hover:bg-slate-50'
                      }`}
                    >
                      <ProfileAvatar
                        src={c.otherUser.mainPhotoUrl}
                        blurDataUrl={c.otherUser.mainPhotoBlurUrl}
                        alt={c.otherUser.fullName}
                        sizeClass="w-12 h-12 rounded-full shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-bold text-slate-900 truncate">{c.otherUser.fullName}</p>
                          {c.lastMessage && (
                            <span className="text-[10px] text-slate-400 shrink-0">
                              {new Date(c.lastMessage.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2 mt-0.5">
                          <p className="text-xs text-slate-500 truncate">
                            {c.lastMessage
                              ? `${c.lastMessage.senderId === user?.id ? 'You: ' : ''}${c.lastMessage.body}`
                              : 'Connected — say hello!'}
                          </p>
                          {c.unreadCount > 0 && (
                            <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#C81E3D] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                              {c.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Column: Active Conversation */}
          <section className={`${selectedId ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0`}>
            {activeConv ? (
              <ChatConversationView
                connectionId={activeConv.connectionId}
                recipientUserId={activeConv.otherUser.userId}
                recipientName={activeConv.otherUser.fullName}
                recipientPhotoUrl={activeConv.otherUser.mainPhotoUrl}
                recipientBlurUrl={activeConv.otherUser.mainPhotoBlurUrl}
                recipientLastActiveAt={activeConv.otherUser.lastActiveAt}
                myPhotoUrl={myPhotoUrl}
                myName={user?.fullName}
                onBack={() => setSearchParams({})}
                onMessagesRead={loadConversations}
                onConnectionEnded={() => {
                  setSearchParams({});
                  loadConversations();
                }}
              />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-[#F7F4EE]">
                <MessageCircle className="w-10 h-10 text-rose-300 mb-3" />
                <p className="text-base font-bold text-slate-800">Select a conversation</p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs">
                  Choose a connected member on the left to read or send messages.
                </p>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
