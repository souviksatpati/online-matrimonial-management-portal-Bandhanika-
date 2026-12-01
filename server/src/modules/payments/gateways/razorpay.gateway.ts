import crypto from 'crypto';
import { PaymentGateway } from './paymentGateway.interface.js';
import { PaymentOrderParams, PaymentOrderResult, PaymentVerificationParams, PaymentRefundResult } from '../types.js';
import { logger } from '../../../utils/logger.js';

export class RazorpayPaymentGateway implements PaymentGateway {
  readonly gatewayName = 'RAZORPAY' as const;
  private keyId: string;
  private keySecret: string;
  private webhookSecret: string;

  constructor() {
    this.keyId = process.env.RAZORPAY_KEY_ID || '';
    this.keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    this.webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';

    if (!this.keyId || !this.keySecret) {
      if (process.env.NODE_ENV === 'production') {
        throw new Error('D7 Violation: RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are mandatory in production.');
      }
      logger.warn({ msg: 'Razorpay keys not configured; mock gateway should be used instead' });
    }
  }

  async createOrder(params: PaymentOrderParams): Promise<PaymentOrderResult> {
    const authHeader = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');
    try {
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: params.amountInr * 100, // Razorpay takes amount in paise
          currency: params.currency,
          receipt: params.receipt,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Razorpay order creation failed: ${JSON.stringify(errorData)}`);
      }

      const data = (await response.json()) as { id: string; amount: number; currency: string };
      return {
        orderId: data.id,
        amountInr: params.amountInr,
        currency: data.currency,
        gateway: 'RAZORPAY',
        keyId: this.keyId,
      };
    } catch (err) {
      logger.error({ msg: 'Failed to create Razorpay order', error: err });
      throw err;
    }
  }

  verifyPaymentSignature(params: PaymentVerificationParams): boolean {
    const body = `${params.orderId}|${params.paymentId}`;
    const expected = crypto.createHmac('sha256', this.keySecret).update(body).digest('hex');
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(params.signature));
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const expected = crypto.createHmac('sha256', this.webhookSecret).update(rawBody).digest('hex');
    try {
      return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
    } catch {
      return false;
    }
  }

  async refundPayment(params: { paymentId: string; amountInr: number; reason?: string }): Promise<PaymentRefundResult> {
    const authHeader = Buffer.from(`${this.keyId}:${this.keySecret}`).toString('base64');
    const response = await fetch(`https://api.razorpay.com/v1/payments/${params.paymentId}/refund`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: params.amountInr * 100,
        notes: { reason: params.reason || 'Admin refund' },
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(`Razorpay refund failed: ${JSON.stringify(err)}`);
    }

    const data = (await response.json()) as { id: string; amount: number; status: string };
    return {
      refundId: data.id,
      amountInr: Math.floor(data.amount / 100),
      status: data.status === 'processed' ? 'SUCCESS' : 'PENDING',
    };
  }
}
