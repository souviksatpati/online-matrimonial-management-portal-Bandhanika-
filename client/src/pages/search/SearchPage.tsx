import React, { useEffect, useState, useCallback } from 'react';
import { discoveryService, SearchCard, SearchFilters } from '../../services/discoveryService.js';
import { getCachedValue } from '../../utils/apiCache.js';
import { ProfileCard } from '../../components/discovery/ProfileCard.js';
import { Search, SlidersHorizontal, RotateCcw, BookmarkPlus, Trash2, X } from 'lucide-react';
import { Sheet } from '../../components/ui/Sheet.js';
import { ErrorRetryBanner } from '../../components/ui/ErrorRetryBanner.js';
import { HeartLoader } from '../../components/ui/HeartLoader.js';

const DEFAULT_FILTERS: SearchFilters = {
  gender: 'any',
  ageMin: 21,
  ageMax: 35,
  maritalStatus: '',
  religion: '',
  motherTongue: '',
  education: '',
  occupation: '',
  state: '',
  city: '',
  diet: '',
  verifiedOnly: false,
  withPhoto: false,
  recentlyActiveDays: '',
  sort: 'recently_joined',
  page: 1,
  limit: 12,
};

export const SearchPage: React.FC = () => {
  const [filters, setFilters] = useState<SearchFilters>(DEFAULT_FILTERS);
  const [matrimonyLookup, setMatrimonyLookup] = useState('');
  const [items, setItems] = useState<SearchCard[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shortlistedIds, setShortlistedIds] = useState<Set<string>>(new Set());
  const [savedSearches, setSavedSearches] = useState<Array<{ id: string; name: string; filters: SearchFilters }>>([]);
  const [saveName, setSaveName] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const runSearch = useCallback(async (activeFilters: SearchFilters) => {
    const cached = getCachedValue<{ items: SearchCard[]; total: number }>(`search:${JSON.stringify(activeFilters)}`);
    if (cached) {
      setItems(cached.items);
      setTotal(cached.total);
      setLoading(false);
    } else {
      setLoading(true);
    }
    setError(null);
    try {
      const [res, sl, saved] = await Promise.all([
        discoveryService.searchProfiles(activeFilters),
        discoveryService.getShortlists().catch(() => []),
        discoveryService.getSavedSearches().catch(() => []),
      ]);
      setItems(res.items);
      setTotal(res.total);
      setShortlistedIds(new Set(sl.map((s) => s.profile.userId)));
      setSavedSearches(saved);
      // Prefetch next page in the background if more results exist
      const currentPage = activeFilters.page || 1;
      const limit = activeFilters.limit || 12;
      if (currentPage * limit < res.total) {
        void discoveryService.searchProfiles({ ...activeFilters, page: currentPage + 1 }).catch(() => {});
      }
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Unable to perform search.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      runSearch(filters);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [runSearch, filters]);

  const handleLookupById = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!matrimonyLookup.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const card = await discoveryService.lookupByMatrimonyId(matrimonyLookup);
      setItems([card]);
      setTotal(1);
    } catch {
      setItems([]);
      setTotal(0);
      setError('No active profile found with that Matrimony ID.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setMatrimonyLookup('');
    setFilters(DEFAULT_FILTERS);
  };

  const handleSaveSearch = async () => {
    if (!saveName.trim()) return;
    await discoveryService.saveSearch(saveName.trim(), filters);
    setSaveName('');
    const saved = await discoveryService.getSavedSearches();
    setSavedSearches(saved);
  };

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

  const activeChips: Array<{ key: string; label: string; clear: () => void }> = [];
  if (filters.gender && filters.gender !== 'any') {
    activeChips.push({ key: 'gender', label: `Looking for: ${filters.gender}`, clear: () => setFilters((f) => ({ ...f, gender: 'any', page: 1 })) });
  }
  if (filters.maritalStatus) {
    activeChips.push({ key: 'maritalStatus', label: `Status: ${filters.maritalStatus.replace('_', ' ')}`, clear: () => setFilters((f) => ({ ...f, maritalStatus: '', page: 1 })) });
  }
  if (filters.religion) {
    activeChips.push({ key: 'religion', label: `Religion: ${filters.religion}`, clear: () => setFilters((f) => ({ ...f, religion: '', page: 1 })) });
  }
  if (filters.motherTongue) {
    activeChips.push({ key: 'motherTongue', label: `Language: ${filters.motherTongue}`, clear: () => setFilters((f) => ({ ...f, motherTongue: '', page: 1 })) });
  }
  if (filters.city) {
    activeChips.push({ key: 'city', label: `City: ${filters.city}`, clear: () => setFilters((f) => ({ ...f, city: '', page: 1 })) });
  }
  if (filters.diet) {
    activeChips.push({ key: 'diet', label: `Diet: ${filters.diet}`, clear: () => setFilters((f) => ({ ...f, diet: '', page: 1 })) });
  }
  if (filters.verifiedOnly) {
    activeChips.push({ key: 'verifiedOnly', label: 'Verified only', clear: () => setFilters((f) => ({ ...f, verifiedOnly: false, page: 1 })) });
  }
  if (filters.withPhoto) {
    activeChips.push({ key: 'withPhoto', label: 'With photo', clear: () => setFilters((f) => ({ ...f, withPhoto: false, page: 1 })) });
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      {/* Header + Matrimony ID Lookup */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
            <Search className="w-6 h-6 text-[#C81E3D]" />
            <span>Search Profiles</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Filter active profiles by age, location, education, community, and verification status.
          </p>
        </div>

        <form onSubmit={handleLookupById} className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            value={matrimonyLookup}
            onChange={(e) => setMatrimonyLookup(e.target.value)}
            placeholder="Exact Matrimony ID (e.g. MTRSEED002)"
            className="px-3.5 py-2 min-h-[44px] rounded-xl border border-slate-300 text-xs sm:text-sm bg-white flex-1 md:w-64 min-w-0 focus:ring-2 focus:ring-rose-500"
          />
          <button
            type="submit"
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-bold shrink-0"
          >
            Lookup
          </button>
        </form>
      </div>

      {/* Mobile Filter Trigger */}
      <div className="lg:hidden flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setFiltersOpen(true)}
          className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-bold text-slate-800 shadow-xs"
        >
          <SlidersHorizontal className="w-4 h-4 text-[#C81E3D]" />
          <span>Advanced Filters</span>
          {activeChips.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-[#C81E3D] text-xs font-extrabold">
              {activeChips.length}
            </span>
          )}
        </button>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-3 text-xs font-bold text-rose-700"
          >
            Reset all
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Desktop Filters Sidebar */}
        <aside className="hidden lg:block bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <SlidersHorizontal className="w-4 h-4 text-rose-600" />
              <span>Filters</span>
            </h2>
            <button
              type="button"
              onClick={handleReset}
              className="text-xs font-semibold text-rose-600 hover:text-rose-800 inline-flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Looking For</label>
              <select
                value={filters.gender || 'any'}
                onChange={(e) => setFilters((f) => ({ ...f, gender: e.target.value, page: 1 }))}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                <option value="any">Preference Default</option>
                <option value="all">All Genders</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Age Min</label>
                <input
                  type="number"
                  min={18}
                  max={80}
                  value={filters.ageMin ?? ''}
                  onChange={(e) => setFilters((f) => ({ ...f, ageMin: e.target.value, page: 1 }))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </div>
              <div>
                <label className="font-bold text-slate-700 block mb-1">Age Max</label>
                <input
                  type="number"
                  min={18}
                  max={80}
                  value={filters.ageMax ?? ''}
                  onChange={(e) => setFilters((f) => ({ ...f, ageMax: e.target.value, page: 1 }))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                />
              </div>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Marital Status</label>
              <select
                value={filters.maritalStatus || ''}
                onChange={(e) => setFilters((f) => ({ ...f, maritalStatus: e.target.value, page: 1 }))}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                <option value="">Any</option>
                <option value="never_married">Never Married</option>
                <option value="divorced">Divorced</option>
                <option value="widowed">Widowed</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Religion</label>
              <select
                value={filters.religion || ''}
                onChange={(e) => setFilters((f) => ({ ...f, religion: e.target.value, page: 1 }))}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                <option value="">Any</option>
                <option value="hindu">Hindu</option>
                <option value="muslim">Muslim</option>
                <option value="christian">Christian</option>
                <option value="sikh">Sikh</option>
                <option value="jain">Jain</option>
                <option value="buddhist">Buddhist</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Mother Tongue</label>
              <select
                value={filters.motherTongue || ''}
                onChange={(e) => setFilters((f) => ({ ...f, motherTongue: e.target.value, page: 1 }))}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                <option value="">Any</option>
                <option value="Bengali">Bengali</option>
                <option value="Hindi">Hindi</option>
                <option value="English">English</option>
                <option value="Marathi">Marathi</option>
                <option value="Tamil">Tamil</option>
                <option value="Telugu">Telugu</option>
                <option value="Gujarati">Gujarati</option>
              </select>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">State / City</label>
              <input
                type="text"
                placeholder="City (e.g. Salt Lake)"
                value={filters.city || ''}
                onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value, page: 1 }))}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
              />
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Diet</label>
              <select
                value={filters.diet || ''}
                onChange={(e) => setFilters((f) => ({ ...f, diet: e.target.value, page: 1 }))}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                <option value="">Any</option>
                <option value="vegetarian">Vegetarian</option>
                <option value="non_vegetarian">Non-Vegetarian</option>
                <option value="eggetarian">Eggetarian</option>
              </select>
            </div>

            <div className="space-y-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!filters.verifiedOnly}
                  onChange={(e) => setFilters((f) => ({ ...f, verifiedOnly: e.target.checked, page: 1 }))}
                  className="rounded text-rose-600"
                />
                <span className="font-semibold text-slate-700">Verified Profiles Only</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!filters.withPhoto}
                  onChange={(e) => setFilters((f) => ({ ...f, withPhoto: e.target.checked, page: 1 }))}
                  className="rounded text-rose-600"
                />
                <span className="font-semibold text-slate-700">With Approved Photo</span>
              </label>
            </div>

            <div>
              <label className="font-bold text-slate-700 block mb-1">Sort By</label>
              <select
                value={filters.sort || 'recently_joined'}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, sort: e.target.value as SearchFilters['sort'], page: 1 }))
                }
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 bg-white"
              >
                <option value="recently_joined">Recently Joined</option>
                <option value="recently_active">Recently Active</option>
              </select>
            </div>

            {/* Save Search */}
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={saveName}
                  onChange={(e) => setSaveName(e.target.value)}
                  placeholder="Save this search..."
                  className="flex-1 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                />
                <button
                  type="button"
                  onClick={handleSaveSearch}
                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700"
                  title="Save search"
                >
                  <BookmarkPlus className="w-4 h-4" />
                </button>
              </div>
              {savedSearches.length > 0 && (
                <div className="space-y-1">
                  {savedSearches.map((s) => (
                    <div key={s.id} className="flex items-center justify-between text-[11px] bg-slate-50 px-2 py-1 rounded">
                      <button
                        type="button"
                        onClick={() => setFilters({ ...DEFAULT_FILTERS, ...s.filters, page: 1 })}
                        className="font-semibold text-slate-700 hover:text-rose-600 truncate"
                      >
                        {s.name}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await discoveryService.deleteSavedSearch(s.id);
                          setSavedSearches((prev) => prev.filter((x) => x.id !== s.id));
                        }}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Results Grid */}
        <div className="lg:col-span-3 space-y-4 min-w-0">
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 hover:bg-rose-100"
                >
                  <span className="capitalize">{chip.label}</span>
                  <X className="w-3.5 h-3.5" />
                </button>
              ))}
            </div>
          )}
          <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
            <span>Showing {items.length} of {total} active profiles</span>
          </div>

          {loading ? (
            <HeartLoader variant="section" label="Searching profiles..." />
          ) : error ? (
            <ErrorRetryBanner message={error} onRetry={() => runSearch(filters)} retrying={loading} />
          ) : items.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-2xl border border-slate-200 space-y-2">
              <p className="text-base font-bold text-slate-800">No profiles matched your filters</p>
              <p className="text-xs text-slate-500">Try resetting or broadening your filter criteria.</p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {items.map((p) => (
                  <ProfileCard
                    key={p.userId}
                    profile={p}
                    isShortlisted={shortlistedIds.has(p.userId)}
                    onToggleShortlist={handleToggleShortlist}
                  />
                ))}
              </div>

              {/* Pagination */}
              {total > (filters.limit || 12) && (
                <div className="flex items-center justify-center gap-3 pt-4">
                  <button
                    type="button"
                    disabled={(filters.page || 1) <= 1}
                    onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) - 1 }))}
                    className="min-h-[44px] px-5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-bold text-slate-600">Page {filters.page || 1}</span>
                  <button
                    type="button"
                    disabled={(filters.page || 1) * (filters.limit || 12) >= total}
                    onClick={() => setFilters((f) => ({ ...f, page: (f.page || 1) + 1 }))}
                    className="min-h-[44px] px-5 py-2 rounded-xl border border-slate-300 bg-white text-sm font-bold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Full-Screen Filters Sheet */}
      <Sheet
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Advanced Filters"
        footer={
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                handleReset();
                setFiltersOpen(false);
              }}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 text-sm font-bold text-slate-700 flex-1"
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#C81E3D] text-white text-sm font-bold flex-1"
            >
              Apply ({total})
            </button>
          </div>
        }
      >
        <div className="space-y-4 text-sm">
          <div>
            <label className="font-bold text-slate-700 block mb-1">Looking For</label>
            <select
              value={filters.gender || 'any'}
              onChange={(e) => setFilters((f) => ({ ...f, gender: e.target.value, page: 1 }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="any">Preference Default</option>
              <option value="all">All Genders</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-bold text-slate-700 block mb-1">Age Min</label>
              <input
                type="number"
                inputMode="numeric"
                min={18}
                max={80}
                value={filters.ageMin ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, ageMin: e.target.value, page: 1 }))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="font-bold text-slate-700 block mb-1">Age Max</label>
              <input
                type="number"
                inputMode="numeric"
                min={18}
                max={80}
                value={filters.ageMax ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, ageMax: e.target.value, page: 1 }))}
                className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Marital Status</label>
            <select
              value={filters.maritalStatus || ''}
              onChange={(e) => setFilters((f) => ({ ...f, maritalStatus: e.target.value, page: 1 }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="">Any</option>
              <option value="never_married">Never Married</option>
              <option value="divorced">Divorced</option>
              <option value="widowed">Widowed</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Religion</label>
            <select
              value={filters.religion || ''}
              onChange={(e) => setFilters((f) => ({ ...f, religion: e.target.value, page: 1 }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="">Any</option>
              <option value="hindu">Hindu</option>
              <option value="muslim">Muslim</option>
              <option value="christian">Christian</option>
              <option value="sikh">Sikh</option>
              <option value="jain">Jain</option>
              <option value="buddhist">Buddhist</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Mother Tongue</label>
            <select
              value={filters.motherTongue || ''}
              onChange={(e) => setFilters((f) => ({ ...f, motherTongue: e.target.value, page: 1 }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="">Any</option>
              <option value="Bengali">Bengali</option>
              <option value="Hindi">Hindi</option>
              <option value="English">English</option>
              <option value="Marathi">Marathi</option>
              <option value="Tamil">Tamil</option>
              <option value="Telugu">Telugu</option>
              <option value="Gujarati">Gujarati</option>
            </select>
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">City</label>
            <input
              type="text"
              placeholder="City (e.g. Salt Lake)"
              value={filters.city || ''}
              onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value, page: 1 }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2"
            />
          </div>
          <div>
            <label className="font-bold text-slate-700 block mb-1">Diet</label>
            <select
              value={filters.diet || ''}
              onChange={(e) => setFilters((f) => ({ ...f, diet: e.target.value, page: 1 }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-300 px-3 py-2 bg-white"
            >
              <option value="">Any</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
            </select>
          </div>
          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={!!filters.verifiedOnly}
              onChange={(e) => setFilters((f) => ({ ...f, verifiedOnly: e.target.checked, page: 1 }))}
              className="w-5 h-5 rounded text-rose-600"
            />
            <span className="font-semibold text-slate-700">Verified Profiles Only</span>
          </label>
          <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
            <input
              type="checkbox"
              checked={!!filters.withPhoto}
              onChange={(e) => setFilters((f) => ({ ...f, withPhoto: e.target.checked, page: 1 }))}
              className="w-5 h-5 rounded text-rose-600"
            />
            <span className="font-semibold text-slate-700">With Approved Photo</span>
          </label>
        </div>
      </Sheet>
    </div>
  );
};
