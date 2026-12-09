import { api } from './api.js';
import { SearchCard } from './discoveryService.js';

export interface InterestItem {
  id: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'WITHDRAWN' | 'EXPIRED';
  note: string | null;
  expiresAt: string;
  createdAt: string;
  profile: SearchCard | null;
}

export interface InterestLimits {
  planCode: string;
  dailyUsed: number;
  dailyLimit: number;
  pendingUsed: number;
  pendingLimit: number;
}

export interface ConnectionItem {
  id: string;
  status: string;
  firstMessageRule: 'either' | 'initiator_only' | 'recipient_only';
  createdAt: string;
  profile: SearchCard | null;
  sharedContact: {
    phone: string | null;
    email: string | null;
    whatsapp: string | null;
  };
  contactRequests: Array<{
    id: string;
    requesterId: string;
    ownerId: string;
    fieldType: 'phone' | 'email' | 'whatsapp';
    status: string;
    expiresAt: string | null;
  }>;
}

export interface InAppNotification {
  id: string;
  eventType: string;
  title: string;
  body: string;
  linkUrl: string | null;
  isRead: boolean;
  createdAt: string;
  actorName?: string | null;
  actorPhotoUrl?: string | null;
  actorBlurUrl?: string | null;
}

export const interactionService = {
  async sendInterest(recipientId: string, note?: string) {
    const res = await api.post('/interests', { recipientId, note: note || undefined });
    return res.data.data;
  },

  async getInterests(direction: 'sent' | 'received', status?: string) {
    const res = await api.get(`/interests/${direction}`, {
      params: status && status !== 'ALL' ? { status } : {},
    });
    return res.data.data as InterestItem[];
  },

  async getLimits() {
    const res = await api.get('/interests/limits');
    return res.data.data as InterestLimits;
  },

  async acceptInterest(id: string) {
    const res = await api.patch(`/interests/${id}/accept`);
    return res.data.data;
  },

  async declineInterest(id: string, quiet = false) {
    const res = await api.patch(`/interests/${id}/reject`, { quiet });
    return res.data.data;
  },

  async withdrawInterest(id: string) {
    const res = await api.patch(`/interests/${id}/withdraw`);
    return res.data.data;
  },

  async getConnections() {
    const res = await api.get('/connections');
    return res.data.data as ConnectionItem[];
  },

  async endConnection(id: string) {
    await api.delete(`/connections/${id}`);
  },

  async updateFirstMessageRule(id: string, firstMessageRule: 'either' | 'initiator_only' | 'recipient_only') {
    await api.patch(`/connections/${id}/first-message-rule`, { firstMessageRule });
  },

  async requestContactShare(connectionId: string, fieldType: 'phone' | 'email' | 'whatsapp', expiresInDays?: number) {
    const res = await api.post(`/connections/${connectionId}/contact-requests`, {
      fieldType,
      expiresInDays,
    });
    return res.data.data as { request: unknown; safeMeetingTips: string[] };
  },

  async decideContactShare(requestId: string, decision: 'approve' | 'decline' | 'revoke') {
    const res = await api.patch(`/contact-requests/${requestId}/${decision}`);
    return res.data.data;
  },

  async getNotifications() {
    const res = await api.get('/notifications');
    return res.data.data as { items: InAppNotification[]; unreadCount: number };
  },

  async markNotificationRead(id: string) {
    await api.patch(`/notifications/${id}/read`);
  },

  async markAllNotificationsRead() {
    await api.patch('/notifications/read-all');
  },

  async deleteNotification(id: string) {
    await api.delete(`/notifications/${id}`);
  },

  async getNotificationPreferences() {
    const res = await api.get('/notifications/preferences');
    return res.data.data;
  },

  async updateNotificationPreferences(prefs: Record<string, boolean>) {
    const res = await api.put('/notifications/preferences', prefs);
    return res.data.data;
  },
};
