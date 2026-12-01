import crypto from 'crypto';
import { prisma } from '../../services/prisma.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../../utils/errors.js';
import { logger } from '../../utils/logger.js';
import { PaymentGateway } from './gateways/paymentGateway.interface.js';
import { MockPaymentGateway } from './gateways/mock.gateway.js';
import { RazorpayPaymentGateway } from './gateways/razorpay.gateway.js';
import { channelService } from '../channels/channel.service.js';

export class PaymentService {
  private gateway: PaymentGateway;

  constructor() {
    const hasRazorpayKeys = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    if (process.env.NODE_ENV === 'production') {
      if (!hasRazorpayKeys) {
        throw new Error('D7 Violation: Production requires configured Razorpay keys. Mock gateway forbidden.');
      }
      this.gateway = new RazorpayPaymentGateway();
    } else {
      this.gateway = hasRazorpayKeys ? new RazorpayPaymentGateway() : new MockPaymentGateway();
    }
  }

  getGateway(): PaymentGateway {
    return this.gateway;
  }

  // Set gateway for testing
  setGateway(gw: PaymentGateway) {
    this.gateway = gw;
  }

  /**
   * List active membership plans for applicants (§13, §27)
   */
  async getPlans() {
    return prisma.membershipPlan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
  }

  /**
   * Get plan by ID
   */
  async getPlanById(planId: string) {
    const plan = await prisma.membershipPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new NotFoundError('Membership plan not found');
    return plan;
  }

  /**
   * Initiate order creation with payment gateway
   */
  async createOrder(userId: string, planId: string) {
    const plan = await this.getPlanById(planId);
    if (plan.priceInr <= 0) {
      throw new BadRequestError('Free plan does not require checkout.');
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError('User not found');

    const generatedOrderId = `ord_${this.gateway.gatewayName.toLowerCase()}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;

    const orderResult = await this.gateway.createOrder({
      orderId: generatedOrderId,
      amountInr: plan.priceInr,
      currency: 'INR',
      receipt: `rcpt_${userId.slice(0, 8)}_${Date.now()}`,
    });

    const transaction = await prisma.paymentTransaction.create({
      data: {
        userId,
        planId,
        orderId: orderResult.orderId,
        amountInr: plan.priceInr,
        currency: 'INR',
        status: 'CREATED',
        gateway: orderResult.gateway,
      },
    });

    return {
      orderId: transaction.orderId,
      amountInr: transaction.amountInr,
      currency: transaction.currency,
      planName: plan.name,
      planCode: plan.code,
      gateway: orderResult.gateway,
      keyId: orderResult.keyId,
    };
  }

  /**
   * Server-side signature verification & subscription activation (§13, D4)
   */
  async verifyAndActivatePayment(userId: string, data: { orderId: string; paymentId: string; signature: string }) {
    const transaction = await prisma.paymentTransaction.findUnique({
      where: { orderId: data.orderId },
      include: { plan: true },
    });

    if (!transaction) throw new NotFoundError('Payment transaction not found');
    if (transaction.userId !== userId) throw new ForbiddenError('Unauthorized transaction.');
    if (transaction.status === 'SUCCESS') {
      return { success: true, message: 'Payment already processed and activated.', transactionId: transaction.id };
    }

    // Verify signature on server
    const isValid = this.gateway.verifyPaymentSignature({
      orderId: data.orderId,
      paymentId: data.paymentId,
      signature: data.signature,
    });

    if (!isValid) {
      await prisma.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: 'FAILED',
          failureReason: 'Invalid payment signature',
        },
      });
      throw new BadRequestError('Payment signature verification failed.');
    }

    return this.completeActivation(transaction, data.paymentId, data.signature, 'browser_checkout');
  }

  /**
   * Internal complete activation: transaction -> subscription -> entitlements -> invoice
   */
  private async completeActivation(
    transaction: {
      id: string;
      userId: string;
      planId: string;
      amountInr: number;
      plan: {
        id: string;
        code: string;
        name: string;
        durationDays: number;
        dailyInterestLimit: number;
        pendingInterestLimit: number;
        dailyProfileViewLimit: number;
        advancedFilters: boolean;
        featuredPlacement: boolean;
        prioritySupport: boolean;
      };
    },
    paymentId: string,
    signature: string,
    source: string
  ) {
    const user = await prisma.user.findUnique({ where: { id: transaction.userId } });
    if (!user) throw new NotFoundError('User not found');

    const plan = transaction.plan;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + plan.durationDays * 24 * 3600 * 1000);

    return prisma.$transaction(async (tx: typeof prisma) => {
      // 1. Deactivate older active subscriptions
      await tx.subscription.updateMany({
        where: { userId: transaction.userId, status: 'ACTIVE' },
        data: { status: 'UPGRADED' },
      });

      // 2. Create new active subscription
      const subscription = await tx.subscription.create({
        data: {
          userId: transaction.userId,
          planId: plan.id,
          planCode: plan.code,
          status: 'ACTIVE',
          startsAt: now,
          expiresAt,
          autoRenew: false, // D4: No dark patterns, no hidden auto-renew
        },
      });

      // 3. Mark transaction SUCCESS
      const updatedTx = await tx.paymentTransaction.update({
        where: { id: transaction.id },
        data: {
          status: 'SUCCESS',
          paymentId,
          signature,
          subscriptionId: subscription.id,
          gatewayResponse: { activatedAt: now.toISOString(), source },
        },
      });

      // 4. Update entitlements
      await tx.entitlement.upsert({
        where: { userId: transaction.userId },
        create: {
          userId: transaction.userId,
          planCode: plan.code,
          dailyInterestLimit: plan.dailyInterestLimit,
          pendingInterestLimit: plan.pendingInterestLimit,
          dailyProfileViewLimit: plan.dailyProfileViewLimit,
          advancedFilters: plan.advancedFilters,
          featuredPlacement: plan.featuredPlacement,
          prioritySupport: plan.prioritySupport,
        },
        update: {
          planCode: plan.code,
          dailyInterestLimit: plan.dailyInterestLimit,
          pendingInterestLimit: plan.pendingInterestLimit,
          dailyProfileViewLimit: plan.dailyProfileViewLimit,
          advancedFilters: plan.advancedFilters,
          featuredPlacement: plan.featuredPlacement,
          prioritySupport: plan.prioritySupport,
        },
      });

      // 5. Generate sequential invoice with GST breakdown (§13)
      const count = await tx.invoice.count();
      const invoiceNumber = `INV-${now.getFullYear()}-${String(count + 1).padStart(5, '0')}`;
      const taxRate = 0.18; // 18% GST standard in India
      const baseAmount = Math.round(transaction.amountInr / (1 + taxRate));
      const taxAmount = transaction.amountInr - baseAmount;

      const invoice = await tx.invoice.create({
        data: {
          invoiceNumber,
          userId: transaction.userId,
          transactionId: updatedTx.id,
          subscriptionId: subscription.id,
          amountInr: baseAmount,
          taxInr: taxAmount,
          totalInr: transaction.amountInr,
          customerName: user.fullName,
          customerEmail: user.email,
          pdfUrl: `/api/payments/invoices/${updatedTx.id}/download`,
        },
      });

      // 6. Dispatch receipt notification
      channelService
        .dispatch({
          userId: transaction.userId,
          eventType: 'security_alert',
          data: {
            title: `Your ${plan.name} Membership is Active`,
            message: `Payment of ₹${transaction.amountInr} received. Invoice: ${invoiceNumber}. Valid until ${expiresAt.toLocaleDateString('en-IN')}.`,
          },
        })
        .catch((e: Error) => logger.warn({ msg: 'Failed to dispatch payment notification', error: e }));

      return {
        success: true,
        message: `Congratulations! Your ${plan.name} subscription is now active until ${expiresAt.toLocaleDateString('en-IN')}.`,
        subscriptionId: subscription.id,
        invoiceNumber: invoice.invoiceNumber,
        expiresAt: expiresAt.toISOString(),
      };
    });
  }

  /**
   * Handle webhook from payment gateway with idempotency check
   * Handles "Paid but browser closed" through idempotent webhook activation
   */
  async handleWebhook(
    rawBody: string,
    signature: string,
    payload: {
      id?: string;
      event_id?: string;
      event?: string;
      eventType?: string;
      payload?: { payment?: { entity?: { order_id?: string; id?: string } } };
      payment?: { order_id?: string; id?: string };
      order_id?: string;
      payment_id?: string;
      orderId?: string;
      paymentId?: string;
    }
  ) {
    const isValid = this.gateway.verifyWebhookSignature(rawBody, signature);
    if (!isValid) {
      throw new BadRequestError('Invalid webhook signature');
    }

    const eventId = payload.id || payload.event_id || `evt_${Date.now()}`;
    const eventType = payload.event || payload.eventType || 'payment.captured';

    // Idempotency check: duplicate webhook must not activate twice
    const existingEvent = await prisma.webhookEvent.findUnique({
      where: { eventId },
    });

    if (existingEvent) {
      logger.info({ msg: 'Webhook duplicate event ignored (idempotent)', eventId });
      return { success: true, idempotent: true, message: 'Event already processed' };
    }

    // Record webhook event first
    await prisma.webhookEvent.create({
      data: {
        eventId,
        eventType,
        payload,
        status: 'PROCESSED',
      },
    });

    // Handle payment capture / order paid events
    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = payload.payload?.payment?.entity || payload.payment || {};
      const orderId = paymentEntity.order_id || payload.order_id;
      const paymentId = paymentEntity.id || payload.payment_id;

      if (orderId) {
        const transaction = await prisma.paymentTransaction.findUnique({
          where: { orderId },
          include: { plan: true },
        });

        if (transaction && transaction.status !== 'SUCCESS') {
          await this.completeActivation(
            transaction,
            paymentId || `pay_wh_${Date.now()}`,
            signature,
            'webhook_capture'
          );
          logger.info({ msg: 'Subscription activated via webhook recovery', orderId });
        }
      }
    }

    return { success: true, eventId, status: 'PROCESSED' };
  }

  /**
   * Get user payment and invoice history
   */
  async getPaymentHistory(userId: string) {
    const [transactions, activeSubscription, invoices] = await Promise.all([
      prisma.paymentTransaction.findMany({
        where: { userId },
        include: { plan: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.subscription.findFirst({
        where: { userId, status: 'ACTIVE' },
        include: { plan: true },
        orderBy: { startsAt: 'desc' },
      }),
      prisma.invoice.findMany({
        where: { userId },
        orderBy: { issuedAt: 'desc' },
      }),
    ]);

    return {
      activeSubscription: activeSubscription
        ? {
          id: activeSubscription.id,
          planCode: activeSubscription.planCode,
          planName: activeSubscription.plan.name,
          startsAt: activeSubscription.startsAt,
          expiresAt: activeSubscription.expiresAt,
          status: activeSubscription.status,
          autoRenew: activeSubscription.autoRenew,
        }
        : null,
      transactions: transactions.map((tx: {
        id: string;
        orderId: string;
        paymentId: string | null;
        amountInr: number;
        currency: string;
        plan: { name: string; code: string };
        status: string;
        gateway: string;
        createdAt: Date;
      }) => ({
        id: tx.id,
        orderId: tx.orderId,
        paymentId: tx.paymentId,
        amountInr: tx.amountInr,
        currency: tx.currency,
        planName: tx.plan.name,
        planCode: tx.plan.code,
        status: tx.status,
        gateway: tx.gateway,
        createdAt: tx.createdAt,
      })),
      invoices: invoices.map((inv: {
        id: string;
        invoiceNumber: string;
        transactionId: string;
        amountInr: number;
        taxInr: number;
        totalInr: number;
        issuedAt: Date;
        pdfUrl: string | null;
      }) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        transactionId: inv.transactionId,
        amountInr: inv.amountInr,
        taxInr: inv.taxInr,
        totalInr: inv.totalInr,
        issuedAt: inv.issuedAt,
        downloadUrl: inv.pdfUrl,
      })),
    };
  }

  /**
   * Cancel subscription cleanly without penalties (keeps benefits until expiresAt per D4)
   */
  async cancelSubscription(userId: string) {
    const sub = await prisma.subscription.findFirst({
      where: { userId, status: 'ACTIVE' },
    });

    if (!sub) {
      throw new BadRequestError('No active subscription found to cancel.');
    }

    await prisma.subscription.update({
      where: { id: sub.id },
      data: {
        autoRenew: false,
        cancelledAt: new Date(),
      },
    });

    return {
      success: true,
      message: 'Your subscription has been cancelled. You will continue to enjoy paid benefits until your plan expires.',
      expiresAt: sub.expiresAt,
    };
  }

  /**
   * Generate Invoice HTML / Printable Document
   */
  async getInvoiceHtml(userId: string, invoiceIdOrTxId: string) {
    const invoice = await prisma.invoice.findFirst({
      where: {
        OR: [{ id: invoiceIdOrTxId }, { transactionId: invoiceIdOrTxId }],
      },
      include: {
        transaction: { include: { plan: true } },
      },
    });

    if (!invoice) throw new NotFoundError('Invoice not found');
    if (invoice.userId !== userId) throw new ForbiddenError('Access denied to invoice');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <title>Tax Invoice - ${invoice.invoiceNumber}</title>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #1f2937; margin: 40px; }
          .header { display: flex; justify-content: space-between; border-bottom: 2px solid #e5e7eb; padding-bottom: 20px; }
          .logo { font-size: 24px; font-weight: bold; color: #C81E3D; }
          .inv-title { font-size: 20px; font-weight: bold; color: #374151; }
          .details { margin-top: 30px; display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
          table { width: 100%; border-collapse: collapse; margin-top: 30px; }
          th, td { border: 1px solid #e5e7eb; padding: 12px; text-align: left; }
          th { background-color: #f9fafb; font-size: 13px; text-transform: uppercase; color: #6b7280; }
          .total-row { font-weight: bold; background-color: #fff1f2; }
          .footer { margin-top: 50px; font-size: 12px; color: #9ca3af; text-align: center; border-top: 1px solid #e5e7eb; padding-top: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="logo">Bandhanika</div>
            <p style="font-size: 12px; color: #6b7280; margin: 4px 0;">Where Every Heart Finds Its Connection</p>
            <p style="font-size: 12px; color: #6b7280; margin: 0;">Bandhanika Matrimonial Services Pvt Ltd<br/>GSTIN: 29AABCU9603R1ZX</p>
          </div>
          <div style="text-align: right;">
            <div class="inv-title">TAX INVOICE</div>
            <p style="margin: 4px 0; font-size: 14px;"><b>Invoice No:</b> ${invoice.invoiceNumber}</p>
            <p style="margin: 0; font-size: 13px; color: #6b7280;"><b>Date:</b> ${invoice.issuedAt.toLocaleDateString('en-IN')}</p>
          </div>
        </div>

        <div class="details">
          <div>
            <h4 style="margin: 0 0 8px 0; font-size: 13px; text-transform: uppercase; color: #6b7280;">Billed To:</h4>
            <p style="margin: 0; font-weight: 600;">${invoice.customerName}</p>
            <p style="margin: 4px 0; font-size: 13px; color: #4b5563;">${invoice.customerEmail}</p>
            ${invoice.customerGstin ? `<p style="margin: 0; font-size: 13px;">GSTIN: ${invoice.customerGstin}</p>` : ''}
          </div>
          <div style="text-align: right;">
            <h4 style="margin: 0 0 8px 0; font-size: 13px; text-transform: uppercase; color: #6b7280;">Payment Details:</h4>
            <p style="margin: 0; font-size: 13px;">Order ID: ${invoice.transaction.orderId}</p>
            <p style="margin: 4px 0; font-size: 13px;">Payment ID: ${invoice.transaction.paymentId || 'N/A'}</p>
            <p style="margin: 0; font-size: 13px; color: #16a34a; font-weight: bold;">Status: Paid</p>
          </div>
        </div>

        <table>
          <thead>
            <tr>
              <th>Description</th>
              <th>Duration</th>
              <th>Rate (INR)</th>
              <th>Tax (GST 18%)</th>
              <th>Total (INR)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><b>${invoice.transaction.plan.name}</b><br/><span style="font-size: 12px; color: #6b7280;">${invoice.transaction.plan.description}</span></td>
              <td>${invoice.transaction.plan.durationDays} Days</td>
              <td>₹${invoice.amountInr}</td>
              <td>₹${invoice.taxInr}</td>
              <td>₹${invoice.totalInr}</td>
            </tr>
            <tr class="total-row">
              <td colspan="4" style="text-align: right;">Grand Total:</td>
              <td>₹${invoice.totalInr}</td>
            </tr>
          </tbody>
        </table>

        <div class="footer">
          <p>This is a computer-generated invoice and does not require a physical signature.</p>
          <p>For questions or support, contact support@bandhanika.com or visit /help.</p>
        </div>
      </body>
      </html>
    `;
  }

  // ─── Admin Methods (Super Admin & Payment Admin) ───────────────────────────

  async adminListPlans() {
    return prisma.membershipPlan.findMany({
      orderBy: { sortOrder: 'asc' },
    });
  }

  async adminUpdatePlan(planId: string, data: Record<string, unknown>) {
    return prisma.membershipPlan.update({
      where: { id: planId },
      data,
    });
  }

  async adminListPayments(page = 1, limit = 20, status?: string) {
    const skip = (page - 1) * limit;
    const where = status ? { status } : {};

    const [transactions, total] = await Promise.all([
      prisma.paymentTransaction.findMany({
        where,
        include: {
          plan: true,
          user: { select: { id: true, matrimonyId: true, fullName: true, email: true } },
          refunds: true,
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.paymentTransaction.count({ where }),
    ]);

    return { transactions, total, page, limit };
  }

  async adminRefundPayment(adminUserId: string, transactionId: string, reason: string, refundAmountInr?: number) {
    const tx = await prisma.paymentTransaction.findUnique({
      where: { id: transactionId },
      include: { plan: true },
    });

    if (!tx) throw new NotFoundError('Transaction not found');
    if (tx.status !== 'SUCCESS') {
      throw new BadRequestError('Only successful transactions can be refunded.');
    }

    const amountToRefund = refundAmountInr || tx.amountInr;
    if (amountToRefund <= 0 || amountToRefund > tx.amountInr) {
      throw new BadRequestError(`Invalid refund amount. Must be between 1 and ${tx.amountInr} INR.`);
    }

    // Call gateway refund
    const refundRes = await this.gateway.refundPayment({
      paymentId: tx.paymentId || tx.orderId,
      amountInr: amountToRefund,
      reason,
    });

    return prisma.$transaction(async (prismaTx: typeof prisma) => {
      const isFullRefund = amountToRefund >= tx.amountInr;
      const newStatus = isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

      // 1. Record refund
      const refundRecord = await prismaTx.paymentRefund.create({
        data: {
          transactionId: tx.id,
          adminUserId,
          amountInr: amountToRefund,
          reason,
          refundGatewayId: refundRes.refundId,
          status: refundRes.status,
        },
      });

      // 2. Update transaction status
      await prismaTx.paymentTransaction.update({
        where: { id: tx.id },
        data: { status: newStatus },
      });

      // 3. If full refund, cancel subscription and reset entitlements back to free
      if (isFullRefund && tx.subscriptionId) {
        await prismaTx.subscription.update({
          where: { id: tx.subscriptionId },
          data: { status: 'CANCELLED', cancelledAt: new Date() },
        });

        const freePlan = await prismaTx.membershipPlan.findUnique({ where: { code: 'FREE' } });
        if (freePlan) {
          await prismaTx.entitlement.update({
            where: { userId: tx.userId },
            data: {
              planCode: 'FREE',
              dailyInterestLimit: freePlan.dailyInterestLimit,
              pendingInterestLimit: freePlan.pendingInterestLimit,
              dailyProfileViewLimit: freePlan.dailyProfileViewLimit,
              advancedFilters: false,
              featuredPlacement: false,
              prioritySupport: false,
            },
          });
        }
      }

      // 4. Log admin audit
      await prismaTx.adminAuditLog.create({
        data: {
          adminId: adminUserId,
          action: 'PAYMENT_REFUND',
          targetType: 'TRANSACTION',
          targetId: tx.id,
          reason,
          details: { amountInr: amountToRefund, refundId: refundRes.refundId },
        },
      });

      return {
        success: true,
        refundId: refundRecord.id,
        amountInr: amountToRefund,
        status: newStatus,
        message: `Refund of ₹${amountToRefund} processed successfully.`,
      };
    });
  }

  async adminGetRevenueSummary() {
    const [totalSuccessTxs, totalRefunds, activeSubsCount] = await Promise.all([
      prisma.paymentTransaction.findMany({
        where: { status: { in: ['SUCCESS', 'PARTIALLY_REFUNDED'] } },
        select: { amountInr: true },
      }),
      prisma.paymentRefund.findMany({
        where: { status: 'SUCCESS' },
        select: { amountInr: true },
      }),
      prisma.subscription.count({
        where: { status: 'ACTIVE' },
      }),
    ]);

    const grossRevenue = totalSuccessTxs.reduce((sum: number, t: { amountInr: number }) => sum + t.amountInr, 0);
    const totalRefunded = totalRefunds.reduce((sum: number, r: { amountInr: number }) => sum + r.amountInr, 0);
    const netRevenue = grossRevenue - totalRefunded;

    return {
      grossRevenueInr: grossRevenue,
      totalRefundedInr: totalRefunded,
      netRevenueInr: netRevenue,
      successfulTransactionsCount: totalSuccessTxs.length,
      refundsCount: totalRefunds.length,
      activeSubscriptionsCount: activeSubsCount,
    };
  }
}

export const paymentService = new PaymentService();
