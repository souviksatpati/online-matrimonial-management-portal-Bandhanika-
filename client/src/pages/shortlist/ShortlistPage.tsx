import React, { useEffect, useState, useCallback } from 'react';
import { discoveryService, SearchCard } from '../../services/discoveryService.js';
import { ProfileCard } from '../../components/discovery/ProfileCard.js';
import { Bookmark, Eye, EyeOff } from 'lucide-react';

type ViewTab = 'shortlist' | 'visited' | 'viewers';

export const ShortlistPage: React.FC = () => {
  const [tab, setTab] = useState<ViewTab>('shortlist');
  const [cards, setCards] = useState<SearchCard[]>([]);
  const [reciprocalHidden, setReciprocalHidden] = useState(false);
  const [viewCount, setViewCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      if (tab === 'shortlist') {
        const res = await discoveryService.getShortlists();
        setCards(res.map((r) => r.profile));
        setReciprocalHidden(false);
      } else {
        const res = await discoveryService.getProfileViews(tab);
        setCards(res.items.map((i) => i.profile));
        setReciprocalHidden(res.reciprocalHidden);
        setViewCount(res.count);
      }
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRemoveShortlist = async (userId: string) => {
    await discoveryService.removeShortlist(userId);
    setCards((prev) => prev.filter((c) => c.userId !== userId));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
          <Bookmark className="w-6 h-6 text-[#C81E3D]" />
          <span>Shortlist &amp; Profile Views</span>
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-1">
          Manage your saved profiles, recently visited profiles, and who viewed your profile.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setTab('shortlist')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
            tab === 'shortlist' ? 'bg-[#C81E3D] text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Shortlisted
        </button>
        <button
          type="button"
          onClick={() => setTab('visited')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
            tab === 'visited' ? 'bg-[#C81E3D] text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Recently Viewed
        </button>
        <button
          type="button"
          onClick={() => setTab('viewers')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold ${
            tab === 'viewers' ? 'bg-[#C81E3D] text-white' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Who Viewed Me
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : reciprocalHidden ? (
        <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center space-y-2">
          <EyeOff className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-base font-bold text-slate-800">{viewCount} profile views in the last 90 days</p>
          <p className="text-xs text-slate-500">
            Because you turned off profile-view visibility, viewer identities are hidden under our reciprocal privacy rule.
          </p>
        </div>
      ) : cards.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <Eye className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-base font-bold text-slate-800">Nothing here yet</p>
          <p className="text-xs text-slate-500">Explore Search or Recommended Matches to discover profiles.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((c) => (
            <ProfileCard
              key={c.userId}
              profile={c}
              isShortlisted={tab === 'shortlist'}
              onToggleShortlist={tab === 'shortlist' ? handleRemoveShortlist : undefined}
            />
          ))}
        </div>
      )}
    </div>
  );
};
