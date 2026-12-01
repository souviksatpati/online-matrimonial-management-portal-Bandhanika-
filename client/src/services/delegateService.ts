import { api } from './api.js';

export type DelegateScope = 'view_only' | 'edit_profile' | 'respond_to_interests';

export interface DelegateGrant {
  id: string;
  relationship: string;
  scopes: DelegateScope[];
  status: string;
  expiresAt: string;
  consentedAt: string | null;
  delegateUserId: string;
  delegateName: string;
  delegateEmail: string;
  delegateMobile: string;
}

export interface ActingGrant {
  id: string;
  ownerUserId: string;
  ownerName: string;
  matrimonyId: string;
  relationship: string;
  scopes: DelegateScope[];
}

export interface ActingProfile {
  ownerUserId: string;
  fullName: string;
  matrimonyId: string;
  profileStatus: string;
  completenessPercent: number;
  aboutYourself: string;
  maritalStatus: string;
  heightCm: number | null;
  religion: string;
  motherTongue: string;
  city: string;
  state: string;
  scopes: DelegateScope[];
  relationship: string;
}

export interface DelegateSettings {
  familyAssistedLabel: boolean;
  ownerConsentStatus: string;
}

export interface ActingProfileEdit {
  aboutYourself?: string;
  maritalStatus?: string;
  heightCm?: number | null;
  religion?: string;
  motherTongue?: string;
  city?: string;
  state?: string;
}

export const delegateService = {
  async getOwnerSettings() {
    const res = await api.get('/delegates/settings');
    return res.data.data as DelegateSettings;
  },

  async list() {
    const res = await api.get('/delegates');
    return res.data.data as DelegateGrant[];
  },

  async invite(input: {
    email?: string;
    mobile?: string;
    relationship: string;
    scopes: DelegateScope[];
  }) {
    const res = await api.post('/delegates/invite', input);
    return res.data.data as {
      id: string;
      status: string;
      devOtp?: string;
    };
  },

  async resendConsentCode(id: string) {
    const res = await api.post(`/delegates/${encodeURIComponent(id)}/consent-code`);
    return res.data.data as { devOtp?: string };
  },

  async consent(id: string, otp: string) {
    const res = await api.post(`/delegates/${encodeURIComponent(id)}/consent`, { otp });
    return res.data.data;
  },

  async updateScopes(id: string, scopes: DelegateScope[]) {
    const res = await api.patch(`/delegates/${encodeURIComponent(id)}/scopes`, { scopes });
    return res.data.data as { id: string; scopes: DelegateScope[] };
  },

  async revoke(id: string) {
    const res = await api.delete(`/delegates/${encodeURIComponent(id)}`);
    return res.data.data as { id: string; status: string };
  },

  async getActingGrants() {
    const res = await api.get('/delegates/acting');
    return res.data.data as ActingGrant[];
  },

  async getActingProfile(ownerId: string) {
    const res = await api.get(`/delegates/acting/${encodeURIComponent(ownerId)}/profile`);
    return res.data.data as ActingProfile;
  },

  async editActingProfile(ownerId: string, input: ActingProfileEdit) {
    const res = await api.put(`/delegates/acting/${encodeURIComponent(ownerId)}/profile`, input);
    return res.data.data;
  },

  async getActingInterests(ownerId: string) {
    const res = await api.get(`/delegates/acting/${encodeURIComponent(ownerId)}/interests`);
    return res.data.data as Array<{
      id: string;
      note: string | null;
      createdAt: string;
      sender: { matrimonyId: string; fullName: string };
    }>;
  },

  async respondToInterest(ownerId: string, interestId: string, decision: 'accept' | 'decline') {
    const res = await api.post(
      `/delegates/acting/${encodeURIComponent(ownerId)}/interests/${encodeURIComponent(interestId)}/respond`,
      { decision }
    );
    return res.data.data;
  },

  async setFamilyAssistedLabel(enabled: boolean) {
    const res = await api.patch('/delegates/family-assisted-label', { enabled });
    return res.data.data as { enabled: boolean };
  },

  async startProfileConsent() {
    const res = await api.post('/delegates/profile-consent/start');
    return res.data.data as { otpSent: boolean; devOtp?: string };
  },

  async confirmProfileConsent(otp: string) {
    const res = await api.post('/delegates/profile-consent/confirm', { otp });
    return res.data.data as { ownerConsentStatus: string };
  },
};
