import crypto from 'crypto';
import { PaymentGateway } from './paymentGateway.interface.js';
import { PaymentOrderParams, PaymentOrderResult, PaymentVerificationParams, PaymentRefundResult } from '../types.js';
import { logger } from '../../../utils/logger.js';

/**
 * Development Mock Payment Gateway (AGENTS.md D7)
 * Safe mock that operates ONLY when NODE_ENV !== 'production'.
 * Refuses in production.
 */
export class MockPaymentGateway implements PaymentGateway {
  readonly gatewayName = 'MOCK' as const;

  constructor() {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('D7 Violation: MockPaymentGateway cannot be initialized in production environment.');
    }
    logger.info({ msg: 'MockPaymentGateway initialized in development mode' });
  }

  async createOrder(params: PaymentOrderParams): Promise<PaymentOrderResult> {
    return {
      orderId: params.orderId,
      amountInr: params.amountInr,
      currency: params.currency,
      gateway: 'MOCK',
      keyId: 'mock_key_id_bandhanika_dev',
    };
  }

  verifyPaymentSignature(params: PaymentVerificationParams): boolean {
    const expected = `mock_sig_${params.orderId}_${params.paymentId}`;
    return params.signature === expected;
  }

  verifyWebhookSignature(rawBody: string, signature: string): boolean {
    const expected = crypto.createHmac('sha256', 'mock_webhook_secret').update(rawBody).digest('hex');
    return signature === expected || signature === 'mock_webhook_valid_sig';
  }

  async refundPayment(params: { paymentId: string; amountInr: number; reason?: string }): Promise<PaymentRefundResult> {
    return {
      refundId: `rfnd_mock_${Date.now()}`,
      amountInr: params.amountInr,
      status: 'SUCCESS',
    };
  }
}
