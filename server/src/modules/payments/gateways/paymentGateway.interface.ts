import { PaymentOrderParams, PaymentOrderResult, PaymentVerificationParams, PaymentRefundResult } from '../types.js';

export interface PaymentGateway {
  readonly gatewayName: 'RAZORPAY' | 'MOCK';

  createOrder(params: PaymentOrderParams): Promise<PaymentOrderResult>;

  verifyPaymentSignature(params: PaymentVerificationParams): boolean;

  verifyWebhookSignature(rawBody: string, signature: string): boolean;

  refundPayment(params: { paymentId: string; amountInr: number; reason?: string }): Promise<PaymentRefundResult>;
}
