import { api } from './api.js';

export interface MembershipPlanItem {
  id: string;
  code: string;
  name: string;
  description: string;
  priceInr: number;
  durationDays: number;
  dailyInterestLimit: number;
  pendingInterestLimit: number;
  dailyProfileViewLimit: number;
  advancedFilters: boolean;
  featuredPlacement: boolean;
  prioritySupport: boolean;
  isActive: boolean;
  sortOrder: number;
}

export interface EntitlementUsageData {
  planCode: string;
  planName: string;
  subscriptionStatus: string;
  expiresAt: string | null;
  daysRemaining: number | null;
  dailyInterests: {
    used: number;
    limit: number;
    remaining: number;
  };
  pendingInterests: {
    used: number;
    limit: number;
    remaining: number;
  };
  dailyProfileViews: {
    used: number;
    limit: number;
    remaining: number;
  };
  features: {
    advancedFilters: boolean;
    featuredPlacement: boolean;
    prioritySupport: boolean;
  };
}

export interface PaymentTransactionItem {
  id: string;
  orderId: string;
  paymentId: string | null;
  amountInr: number;
  currency: string;
  planName: string;
  planCode: string;
  status: string;
  gateway: string;
  createdAt: string;
}

export interface InvoiceItem {
  id: string;
  invoiceNumber: string;
  transactionId: string;
  amountInr: number;
  taxInr: number;
  totalInr: number;
  issuedAt: string;
  downloadUrl: string;
}

export class PaymentApiService {
  async getPlans(): Promise<MembershipPlanItem[]> {
    const res = await api.get('/plans');
    return res.data.data;
  }

  async getUsageMeter(): Promise<EntitlementUsageData> {
    const res = await api.get('/entitlements/usage');
    return res.data.data;
  }

  async createOrder(planId: string): Promise<{
    orderId: string;
    amountInr: number;
    currency: string;
    planName: string;
    planCode: string;
    gateway: string;
    keyId?: string;
  }> {
    const res = await api.post('/payments/create-order', { planId });
    return res.data.data;
  }

  async verifyPayment(orderId: string, paymentId: string, signature: string): Promise<{
    success: boolean;
    message: string;
    subscriptionId: string;
    invoiceNumber: string;
    expiresAt: string;
  }> {
    const res = await api.post('/payments/verify', { orderId, paymentId, signature });
    return res.data;
  }

  async getPaymentHistory(): Promise<{
    activeSubscription: any;
    transactions: PaymentTransactionItem[];
    invoices: InvoiceItem[];
  }> {
    const res = await api.get('/payments/history');
    return res.data.data;
  }

  async cancelSubscription(): Promise<{ success: boolean; message: string; expiresAt: string }> {
    const res = await api.post('/payments/cancel-subscription');
    return res.data;
  }

  // ─── Admin Methods ──────────────────────────────────────────────────────────

  async adminGetRevenueSummary(): Promise<{
    grossRevenueInr: number;
    totalRefundedInr: number;
    netRevenueInr: number;
    successfulTransactionsCount: number;
    refundsCount: number;
    activeSubscriptionsCount: number;
  }> {
    const res = await api.get('/admin/payments/revenue-summary');
    return res.data.data;
  }

  async adminListPayments(page = 1, limit = 20, status?: string): Promise<{
    transactions: any[];
    total: number;
    page: number;
    limit: number;
  }> {
    const res = await api.get('/admin/payments', { params: { page, limit, status } });
    return res.data.data;
  }

  async adminRefund(transactionId: string, reason: string, amountInr?: number): Promise<any> {
    const res = await api.post(`/admin/payments/${transactionId}/refund`, { reason, amountInr });
    return res.data;
  }

  async adminListPlans(): Promise<MembershipPlanItem[]> {
    const res = await api.get('/admin/plans');
    return res.data.data;
  }

  async adminUpdatePlan(planId: string, data: Partial<MembershipPlanItem>): Promise<any> {
    const res = await api.put(`/admin/plans/${planId}`, data);
    return res.data;
  }
}

export const paymentApiService = new PaymentApiService();
export const paymentService = paymentApiService;
export type PaymentTransaction = PaymentTransactionItem;
export type MembershipPlan = MembershipPlanItem;
