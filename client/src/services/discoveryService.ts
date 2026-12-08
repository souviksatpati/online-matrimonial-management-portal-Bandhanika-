import { api } from './api.js';
import { cachedFetch } from '../utils/apiCache.js';

export interface SearchCard {
  userId: string;
  matrimonyId: string;
  fullName: string;
  gender: string;
  age: number;
  heightCm: number | null;
  maritalStatus: string | null;
  religion: string | null;
  community?: string | null;
  motherTongue: string | null;
  highestEducation: string | null;
  occupation: string | null;
  city: string | null;
  state: string | null;
  diet: string | null;
  aboutExcerpt?: string | null;
  verificationLevel: number;
  verificationLabel: string;
  familyAssistedLabel: boolean;
  hasApprovedPhoto: boolean;
  mainPhotoUrl: string | null;
  mainPhotoBlurUrl?: string | null;
  isDemo?: boolean;
  isConnected?: boolean;
}

export interface MatchResult {
  profile: SearchCard;
  matchScore: number;
  isMutual: boolean;
  matchedCriteria: string[];
  disclaimer: string;
}

export interface SearchFilters {
  gender?: string;
  ageMin?: number | string;
  ageMax?: number | string;
  heightMinCm?: number | string;
  heightMaxCm?: number | string;
  maritalStatus?: string;
  religion?: string;
  motherTongue?: string;
  education?: string;
  occupation?: string;
  state?: string;
  city?: string;
  diet?: string;
  verifiedOnly?: boolean;
  withPhoto?: boolean;
  recentlyActiveDays?: number | string;
  sort?: 'recently_joined' | 'recently_active' | 'relevance';
  page?: number;
  limit?: number;
}

export const discoveryService = {
  async searchProfiles(filters: SearchFilters) {
    const cleanParams: Record<string, unknown> = {};
    Object.entries(filters).forEach(([k, v]) => {
      if (v !== '' && v !== undefined && v !== null && v !== false) {
        cleanParams[k] = v;
      }
    });
    const cacheKey = `search:${JSON.stringify(cleanParams)}`;
    return cachedFetch(
      cacheKey,
      async () => {
        const res = await api.get('/search/profiles', { params: cleanParams });
        return res.data.data as { items: SearchCard[]; total: number; page: number; limit: number };
      },
      30_000
    );
  },

  async lookupByMatrimonyId(matrimonyId: string) {
    const res = await api.get(`/search/by-id/${encodeURIComponent(matrimonyId.trim())}`);
    return res.data.data as SearchCard;
  },

  async getPublicProfile(matrimonyId: string) {
    const id = matrimonyId.trim().toUpperCase();
    return cachedFetch(
      `profile:${id}`,
      async () => {
        const res = await api.get(`/profiles/${encodeURIComponent(id)}`);
        return res.data.data;
      },
      60_000
    );
  },

  prefetchPublicProfile(matrimonyId: string) {
    void this.getPublicProfile(matrimonyId).catch(() => {});
  },

  async getMatches(tab: 'recommended' | 'mutual') {
    return cachedFetch(
      `matches:${tab}`,
      async () => {
        const res = await api.get(`/matches/${tab}`);
        return res.data.data as MatchResult[];
      },
      45_000
    );
  },

  async getDiscoveryList(type: 'latest' | 'recently_joined' | 'verified' | 'recently_active') {
    return cachedFetch(
      `discovery:${type}`,
      async () => {
        const res = await api.get('/matches/lists', { params: { type } });
        return res.data.data as SearchCard[];
      },
      45_000
    );
  },

  async markNotInterested(targetUserId: string, reason = 'other') {
    await api.post('/feedback/not-interested', { targetUserId, reason });
  },

  async addShortlist(profileId: string, privateNote?: string) {
    await api.post(`/shortlists/${profileId}`, { privateNote });
  },

  async removeShortlist(profileId: string) {
    await api.delete(`/shortlists/${profileId}`);
  },

  async getShortlists() {
    const res = await api.get('/shortlists');
    return res.data.data as Array<{
      id: string;
      privateNote: string | null;
      addedAt: string;
      profile: SearchCard;
    }>;
  },

  async getProfileViews(type: 'visited' | 'viewers') {
    const res = await api.get('/profile-views', { params: { type } });
    return res.data.data as {
      reciprocalHidden: boolean;
      count: number;
      items: Array<{ id: string; viewedAt: string; profile: SearchCard }>;
    };
  },

  async saveSearch(name: string, filters: SearchFilters) {
    const res = await api.post('/searches', { name, filters });
    return res.data.data;
  },

  async getSavedSearches() {
    const res = await api.get('/searches');
    return res.data.data as Array<{ id: string; name: string; filters: SearchFilters }>;
  },

  async deleteSavedSearch(id: string) {
    await api.delete(`/searches/${id}`);
  },
};
