import React, { useEffect, useState, useCallback } from 'react';
import { discoveryService, MatchResult, SearchCard } from '../../services/discoveryService.js';
import { ProfileCard } from '../../components/discovery/ProfileCard.js';
import { Sparkles, Info, RefreshCw } from 'lucide-react';

type TabKey = 'recommended' | 'mutual' | 'verified' | 'recently_joined' | 'recently_active';

export const MatchesPage: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('recommended');
  const [matches, setMatches] = useState<MatchResult[]>([]);
  const [listCards, setListCards] = useState<SearchCard[]>([]);
  const [shortlistedIds, setShortlistedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sl] = await Promise.all([discoveryService.getShortlists().catch(() => [])]);
      setShortlistedIds(new Set(sl.map((s) => s.profile.userId)));

      if (tab === 'recommended' || tab === 'mutual') {
        const res = await discoveryService.getMatches(tab);
        setMatches(res);
        setListCards([]);
      } else {
        const res = await discoveryService.getDiscoveryList(tab);
        setListCards(res);
        setMatches([]);
      }
    } catch {
      setError('Unable to load matches right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleShortlist = async (userId: string) => {
    if (shortlistedIds.has(userId)) {
      await discoveryService.removeShortlist(userId);
      setShortlistedIds((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    } else {
      await discoveryService.addShortlist(userId);
      setShortlistedIds((prev) => new Set(prev).add(userId));
    }
  };

  const handleNotInterested = async (userId: string) => {
    await discoveryService.markNotInterested(userId, 'other');
    setMatches((prev) => prev.filter((m) => m.profile.userId !== userId));
    setListCards((prev) => prev.filter((c) => c.userId !== userId));
  };

  const tabs: Array<{ key: TabKey; label: string }> = [
    { key: 'recommended', label: 'Recommended' },
    { key: 'mutual', label: 'Mutual Matches' },
    { key: 'verified', label: 'Verified' },
    { key: 'recently_joined', label: 'Recently Joined' },
    { key: 'recently_active', label: 'Recently Active' },
  ];

  const isMatchTab = tab === 'recommended' || tab === 'mutual';
  const count = isMatchTab ? matches.length : listCards.length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#C81E3D]" />
            <span>Your Matches</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              Matches are based on two-way <strong>preference similarity, not guaranteed compatibility</strong>.
            </span>
          </p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              tab === t.key
                ? 'bg-[#C81E3D] text-white shadow-sm'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-200/70 animate-pulse" />
          ))}
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-rose-800 font-medium">{error}</div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#C81E3D] text-white text-xs font-bold hover:bg-[#A61731] self-start sm:self-auto"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      ) : count === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
          <p className="text-base font-bold text-slate-800">No matching profiles found in this view yet</p>
          <p className="text-xs text-slate-500">
            Try relaxing some strict must-have partner preferences or explore Search with broader filters.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isMatchTab
            ? matches.map((m) => (
                <ProfileCard
                  key={m.profile.userId}
                  profile={m.profile}
                  matchScore={m.matchScore}
                  isMutual={m.isMutual}
                  matchedCriteria={m.matchedCriteria}
                  isShortlisted={shortlistedIds.has(m.profile.userId)}
                  onToggleShortlist={handleToggleShortlist}
                  onNotInterested={handleNotInterested}
                />
              ))
            : listCards.map((c) => (
                <ProfileCard
                  key={c.userId}
                  profile={c}
                  isShortlisted={shortlistedIds.has(c.userId)}
                  onToggleShortlist={handleToggleShortlist}
                  onNotInterested={handleNotInterested}
                />
              ))}
        </div>
      )}
    </div>
  );
};
