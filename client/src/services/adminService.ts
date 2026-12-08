import { api, fetchCsrfToken } from './api.js';

const API_BASE = '/api/admin';

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
  permissions: string[];
}

export interface DashboardMetrics {
  users: { total: number; active: number; verified: number };
  profiles: { pendingApproval: number; active: number; rejected: number; pendingPhotos: number };
  interactions: { interests: number; connections: number; conversations: number };
  trustAndSafety: { pendingReports: number; openTickets: number };
  billing: { activeSubscriptions: number; revenueInr: number };
}

class AdminService {
  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    const token = localStorage.getItem('bandhanika_admin_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async login(email: string, password: string, totpCode?: string) {
    try {
      const res = await api.post('/admin/auth/login', { email, password, totpCode });
      const data = res.data;
      if (data.token) {
        localStorage.setItem('bandhanika_admin_token', data.token);
      }
      return data;
    } catch (err: any) {
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        'Login failed';
      throw new Error(msg);
    }
  }

  async logout() {
    try {
      await fetchCsrfToken();
      await api.post(
        '/admin/auth/logout',
        {},
        { headers: this.getHeaders() }
      );
    } finally {
      localStorage.removeItem('bandhanika_admin_token');
    }
  }

  async getMe(): Promise<{ success: boolean; admin: AdminUser }> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Unauthorized');
    return data;
  }

  async getMetrics(): Promise<DashboardMetrics> {
    const res = await fetch(`${API_BASE}/dashboard`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch metrics');
    return data.data;
  }

  // Profile review queue
  async getPendingProfiles(page = 1, limit = 20) {
    const res = await fetch(`${API_BASE}/moderation/profiles?page=${page}&limit=${limit}`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch pending profiles');
    return data.data;
  }

  async getProfileReviewDetails(userId: string) {
    const res = await fetch(`${API_BASE}/moderation/profiles/${userId}`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch profile details');
    return data.data;
  }

  async approveProfile(userId: string) {
    const res = await fetch(`${API_BASE}/moderation/profiles/${userId}/approve`, {
      method: 'POST',
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to approve profile');
    return data;
  }

  async rejectProfile(userId: string, reason: string) {
    const res = await fetch(`${API_BASE}/moderation/profiles/${userId}/reject`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to reject profile');
    return data;
  }

  async requestCorrections(userId: string, feedback: string) {
    const res = await fetch(`${API_BASE}/moderation/profiles/${userId}/request-corrections`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ feedback }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to request corrections');
    return data;
  }

  // Photo review queue
  async getPendingPhotos(page = 1, limit = 20) {
    const res = await fetch(`${API_BASE}/moderation/photos?page=${page}&limit=${limit}`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch pending photos');
    return data.data;
  }

  async getVerificationQueue() {
    const res = await fetch(`${API_BASE}/verification/requests`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Failed to load verification requests');
    return data.data;
  }

  async getVerificationDetails(requestId: string) {
    const res = await fetch(`${API_BASE}/verification/requests/${encodeURIComponent(requestId)}`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Failed to load verification details');
    return data.data;
  }

  async reviewVerification(
    requestId: string,
    decision: 'APPROVED' | 'REJECTED',
    matchResult: 'matched' | 'not_matched',
    reason?: string
  ) {
    const res = await fetch(
      `${API_BASE}/verification/requests/${encodeURIComponent(requestId)}/decision`,
      {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({ decision, matchResult, reason }),
        credentials: 'include',
      }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.error?.message || 'Failed to review verification');
    return data.data;
  }

  async reviewPhoto(photoId: string, action: 'approve' | 'reject', reason?: string) {
    const res = await fetch(`${API_BASE}/moderation/photos/${photoId}/review`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ action, reason }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to review photo');
    return data;
  }

  // Users management & enforcement
  async searchUsers(query = '', status = '', page = 1, limit = 20) {
    const res = await fetch(
      `${API_BASE}/moderation/users?q=${encodeURIComponent(query)}&status=${encodeURIComponent(status)}&page=${page}&limit=${limit}`,
      { headers: this.getHeaders(), credentials: 'include' }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to search users');
    return data.data;
  }

  async hideProfile(userId: string, reason: string) {
    const res = await fetch(`${API_BASE}/moderation/users/${userId}/hide`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to hide profile');
    return data;
  }

  async suspendUser(userId: string, days: number, reason: string) {
    const res = await fetch(`${API_BASE}/moderation/users/${userId}/suspend`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ days, reason }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to suspend user');
    return data;
  }

  async restoreUser(userId: string, reason: string) {
    const res = await fetch(`${API_BASE}/moderation/users/${userId}/restore`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to restore user');
    return data;
  }

  async banUser(userId: string, secondaryAdminId: string, reason: string) {
    const res = await fetch(`${API_BASE}/moderation/users/${userId}/ban`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ secondaryAdminId, reason }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to ban user');
    return data;
  }

  // Reports
  async getReports(page = 1, limit = 20, status = '', category = '') {
    const res = await fetch(
      `${API_BASE}/reports?page=${page}&limit=${limit}&status=${encodeURIComponent(status)}&category=${encodeURIComponent(category)}`,
      { headers: this.getHeaders(), credentials: 'include' }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch reports');
    return data.data;
  }

  async getReportById(reportId: string) {
    const res = await fetch(`${API_BASE}/reports/${reportId}`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch report');
    return data.data;
  }

  async updateReportStatus(reportId: string, status: string, adminNotes?: string, actionTaken?: string) {
    const res = await fetch(`${API_BASE}/reports/${reportId}/status`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ status, adminNotes, actionTaken }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to update report status');
    return data;
  }

  // Support
  async getSupportTickets(page = 1, limit = 20, status = '', priority = '') {
    const res = await fetch(
      `${API_BASE}/support/tickets?page=${page}&limit=${limit}&status=${encodeURIComponent(status)}&priority=${encodeURIComponent(priority)}`,
      { headers: this.getHeaders(), credentials: 'include' }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch support tickets');
    return data.data;
  }

  async getTicketById(ticketId: string) {
    const res = await fetch(`${API_BASE}/support/tickets/${ticketId}`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch ticket');
    return data.data;
  }

  async replyTicket(ticketId: string, message: string) {
    const res = await fetch(`${API_BASE}/support/tickets/${ticketId}/messages`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ message }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to reply to ticket');
    return data;
  }

  async updateTicketStatus(ticketId: string, status: string, assignedAdminId?: string) {
    const res = await fetch(`${API_BASE}/support/tickets/${ticketId}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ status, assignedAdminId }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to update ticket status');
    return data;
  }

  // CMS & Settings
  async getCmsItems(contentType?: string) {
    const url = contentType ? `${API_BASE}/cms?contentType=${encodeURIComponent(contentType)}` : `${API_BASE}/cms`;
    const res = await fetch(url, { headers: this.getHeaders(), credentials: 'include' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch CMS items');
    return data.data;
  }

  async upsertCmsItem(item: {
    slug: string;
    contentType: string;
    title: string;
    body: string;
    metadata?: any;
    isPublished?: boolean;
  }) {
    const res = await fetch(`${API_BASE}/cms`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(item),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to save CMS item');
    return data;
  }

  async getSystemSettings() {
    const res = await fetch(`${API_BASE}/settings`, {
      headers: this.getHeaders(),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch system settings');
    return data.data;
  }

  async updateSystemSetting(key: string, value: any) {
    const res = await fetch(`${API_BASE}/settings/${key}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ value }),
      credentials: 'include',
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to update system setting');
    return data;
  }

  // Audit Logs
  async getAuditLogs(page = 1, limit = 25, action = '', targetType = '') {
    const res = await fetch(
      `${API_BASE}/audit-logs?page=${page}&limit=${limit}&action=${encodeURIComponent(action)}&targetType=${encodeURIComponent(targetType)}`,
      { headers: this.getHeaders(), credentials: 'include' }
    );
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch audit logs');
    return data.data;
  }
}

export const adminService = new AdminService();
