export type PlanCode = 'FREE' | 'SILVER' | 'GOLD' | 'PLATINUM';

export type PaymentStatus =
  | 'CREATED'
  | 'ATTEMPTED'
  | 'SUCCESS'
  | 'FAILED'
  | 'REFUNDED'
  | 'PARTIALLY_REFUNDED';

export type SubscriptionStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'UPGRADED';

export interface PaymentOrderParams {
  orderId: string;
  amountInr: number;
  currency: string;
  receipt: string;
}

export interface PaymentOrderResult {
  orderId: string;
  amountInr: number;
  currency: string;
  gateway: 'RAZORPAY' | 'MOCK';
  keyId?: string;
}

export interface PaymentVerificationParams {
  orderId: string;
  paymentId: string;
  signature: string;
}

export interface PaymentRefundResult {
  refundId: string;
  amountInr: number;
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
}

export interface EntitlementUsage {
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
