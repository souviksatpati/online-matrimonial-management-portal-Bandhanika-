export interface PrivacySettings {
  id?: string;
  profileVisibility: 'everyone' | 'connections' | 'hidden';
  whoCanSendInterests: 'all' | 'verified_only' | 'must_haves_only' | 'with_photo_only';
  firstMessageControl: 'either' | 'initiator_only' | 'recipient_only';
  pauseInterests: boolean;
  showOnlineStatus: boolean;
  showLastSeen: boolean;
  profileViewVisibility: boolean;
  contactVisibility: 'only_me' | 'connections';
  weightVisibility?: string;
  casteVisibility?: string;
  incomeVisibility?: string;
  companyVisibility?: string;
  familyVisibility?: string;
}

export interface HiddenFromRule {
  id: string;
  ruleType: 'matrimony_id' | 'city' | 'employer';
  matchValue: string;
  createdAt: string;
}

export interface BlockedUserItem {
  id: string;
  targetUserId: string;
  matrimonyId: string;
  gender: string;
  age?: number;
  blockedAt: string;
}

export interface NotificationPreferences {
  interestReceived: boolean;
  interestAccepted: boolean;
  interestDeclined: boolean;
  interestExpiring: boolean;
  connectionEnded: boolean;
  contactShareRequest: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  newRecommendation: boolean;
  messageReceived: boolean;
  securityAlerts: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string | null;
  quietHoursEnd: string | null;
  digestFrequency: string;
  marketingConsent: boolean;
  unsubscribeToken?: string;
}

class SettingsService {
  private async getCsrfToken(): Promise<string> {
    try {
      const res = await fetch('/api/auth/csrf-token', { credentials: 'include' });
      const data = await res.json();
      return data.csrfToken || '';
    } catch {
      return '';
    }
  }

  private async request(url: string, options: Parameters<typeof fetch>[1] = {}): Promise<any> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...((options.headers as Record<string, string>) || {}),
    };

    if (options.method && options.method !== 'GET') {
      const csrf = await this.getCsrfToken();
      if (csrf) headers['x-csrf-token'] = csrf;
    }

    const res = await fetch(url, {
      ...options,
      headers,
      credentials: 'include',
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error?.message || data.message || `Request failed with status ${res.status}`);
    }
    return data.data !== undefined ? data.data : data;
  }

  // ─── Privacy ─────────────────────────────────────────────────────────────
  async getPrivacySettings(): Promise<PrivacySettings> {
    return this.request('/api/settings/privacy');
  }

  async updatePrivacySettings(settings: Partial<PrivacySettings>): Promise<PrivacySettings> {
    return this.request('/api/settings/privacy', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  async getHiddenFromRules(): Promise<HiddenFromRule[]> {
    return this.request('/api/settings/privacy/hidden-from');
  }

  async addHiddenFromRule(ruleType: 'matrimony_id' | 'city' | 'employer', matchValue: string): Promise<HiddenFromRule> {
    return this.request('/api/settings/privacy/hidden-from', {
      method: 'POST',
      body: JSON.stringify({ ruleType, matchValue }),
    });
  }

  async deleteHiddenFromRule(id: string): Promise<void> {
    await this.request(`/api/settings/privacy/hidden-from/${id}`, { method: 'DELETE' });
  }

  // ─── Blocks ──────────────────────────────────────────────────────────────
  async getBlockedUsers(): Promise<BlockedUserItem[]> {
    return this.request('/api/blocks');
  }

  async blockUser(userId: string): Promise<any> {
    return this.request(`/api/blocks/${userId}`, { method: 'POST' });
  }

  async unblockUser(userId: string): Promise<any> {
    return this.request(`/api/blocks/${userId}`, { method: 'DELETE' });
  }

  // ─── Notifications & Channels ─────────────────────────────────────────────
  async getNotificationPreferences(): Promise<NotificationPreferences> {
    return this.request('/api/notifications/preferences');
  }

  async updateNotificationPreferences(prefs: Partial<NotificationPreferences>): Promise<NotificationPreferences> {
    return this.request('/api/notifications/preferences', {
      method: 'PUT',
      body: JSON.stringify(prefs),
    });
  }

  async getDeliveryLogs(page = 1, limit = 20): Promise<{ logs: any[]; total: number }> {
    return this.request(`/api/notifications/delivery-logs?page=${page}&limit=${limit}`);
  }

  // ─── Account & Security ───────────────────────────────────────────────────
  async changePassword(currentPassword: string, newPassword: string): Promise<any> {
    return this.request('/api/account/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  async setupTotp(): Promise<{ secret: string; otpauthUrl: string }> {
    return this.request('/api/account/2fa/setup', { method: 'POST' });
  }

  async enableTotp(secret: string, code: string): Promise<any> {
    return this.request('/api/account/2fa/enable', {
      method: 'POST',
      body: JSON.stringify({ secret, code }),
    });
  }

  async disableTotp(currentPassword: string): Promise<any> {
    return this.request('/api/account/2fa/disable', {
      method: 'POST',
      body: JSON.stringify({ currentPassword }),
    });
  }

  async pauseProfile(): Promise<any> {
    return this.request('/api/account/pause', { method: 'POST' });
  }

  async reactivateProfile(): Promise<any> {
    return this.request('/api/account/reactivate', { method: 'POST' });
  }

  async deactivateAccount(reason?: string): Promise<any> {
    return this.request('/api/account/deactivate', {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
  }

  async requestDeletion(password: string, reason?: string): Promise<any> {
    return this.request('/api/account/deletion-request', {
      method: 'POST',
      body: JSON.stringify({ password, reason }),
    });
  }

  async cancelDeletion(): Promise<any> {
    return this.request('/api/account/deletion-cancel', { method: 'POST' });
  }

  async markFoundMatch(outcome: 'engaged' | 'married', successStoryConsent = false, storyText?: string): Promise<any> {
    return this.request('/api/account/mark-matched', {
      method: 'POST',
      body: JSON.stringify({ outcome, successStoryConsent, storyText }),
    });
  }

  async exportPersonalData(): Promise<any> {
    return this.request('/api/account/export');
  }

  async withdrawConsent(consentType: string): Promise<any> {
    return this.request('/api/account/consent-withdraw', {
      method: 'POST',
      body: JSON.stringify({ consentType }),
    });
  }

  async getSessions(): Promise<{ success: boolean; data: any[] }> {
    return this.request('/api/auth/sessions');
  }

  async revokeSession(sessionId: string): Promise<any> {
    return this.request(`/api/auth/sessions/${sessionId}`, { method: 'DELETE' });
  }
}

export const settingsService = new SettingsService();
