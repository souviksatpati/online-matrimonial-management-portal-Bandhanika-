import { api } from './api.js';

export interface VerificationRequest {
  id: string;
  level: number;
  status: string;
  documentType: string | null;
  matchResult: string | null;
  decisionReason: string | null;
  appealedAt: string | null;
  verifiedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface VerificationStatus {
  level: number;
  badges: string[];
  contact: { emailVerified: boolean; mobileVerified: boolean };
  ownerConsentStatus: string;
  requests: VerificationRequest[];
  reverifyAfterMonths: number;
}

export const verificationService = {
  async getStatus() {
    const res = await api.get('/verification/status');
    return res.data.data as VerificationStatus;
  },

  async submitSelfie(file: File, consent: boolean) {
    const formData = new FormData();
    formData.append('selfie', file);
    formData.append('consent', String(consent));
    const res = await api.post('/verification/photo/start', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data as Pick<VerificationRequest, 'id' | 'level' | 'status' | 'createdAt'>;
  },

  async submitId(documentType: string) {
    const res = await api.post('/verification/id/start', { documentType, consent: true });
    return res.data.data as Pick<VerificationRequest, 'id' | 'level' | 'status' | 'documentType' | 'createdAt'>;
  },

  async appeal(requestId: string, message: string) {
    const res = await api.post(`/verification/requests/${encodeURIComponent(requestId)}/appeal`, { message });
    return res.data.data as Pick<VerificationRequest, 'id' | 'level' | 'status' | 'appealedAt'>;
  },

  async startMobileChange(mobile: string) {
    const res = await api.post('/verification/mobile-change/start', { mobile });
    return res.data.data as { success: boolean; devOtp?: string };
  },

  async confirmMobileChange(otp: string) {
    const res = await api.post('/verification/mobile-change/confirm', { otp });
    return res.data.data as { mobileVerified: boolean; verificationLevel: number };
  },
};
