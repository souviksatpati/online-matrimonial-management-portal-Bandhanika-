import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/auth.js';
import { paymentService } from './payment.service.js';
import { entitlementService } from '../entitlements/entitlement.service.js';
import { requireAdminAuth, requireAdminRole } from '../admin/admin.rbac.middleware.js';
import { ADMIN_ROLES } from '../admin/admin.roles.js';

export const paymentRouter = Router();

const CreateOrderSchema = z.object({
  planId: z.string().uuid(),
});

const VerifyPaymentSchema = z.object({
  orderId: z.string().min(1),
  paymentId: z.string().min(1),
  signature: z.string().min(1),
});

const RefundSchema = z.object({
  reason: z.string().min(3).max(255),
  amountInr: z.number().int().positive().optional(),
});

/**
 * Public: Get active membership plans
 */
paymentRouter.get('/plans', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const plans = await paymentService.getPlans();
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
});

/**
 * Authenticated: Get user usage meter and active plan
 */
paymentRouter.get('/entitlements/usage', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const usage = await entitlementService.getUsageMeter(req.user!.id);
    res.json({ success: true, data: usage });
  } catch (err) {
    next(err);
  }
});

/**
 * Authenticated: Create payment order
 */
paymentRouter.post('/payments/create-order', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { planId } = CreateOrderSchema.parse(req.body);
    const order = await paymentService.createOrder(req.user!.id, planId);
    res.status(201).json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
});

/**
 * Authenticated: Verify payment and activate subscription
 */
paymentRouter.post('/payments/verify', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = VerifyPaymentSchema.parse(req.body);
    const result = await paymentService.verifyAndActivatePayment(req.user!.id, body);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * Webhook: Public webhook handler with signature check & idempotency
 */
paymentRouter.post('/payments/webhook', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = (req.headers['x-razorpay-signature'] as string) || (req.headers['x-mock-signature'] as string) || '';
    const rawBody = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const payload = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;

    const result = await paymentService.handleWebhook(rawBody, signature, payload);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * Authenticated: Get payment and invoice history
 */
paymentRouter.get('/payments/history', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const history = await paymentService.getPaymentHistory(req.user!.id);
    res.json({ success: true, data: history });
  } catch (err) {
    next(err);
  }
});

/**
 * Authenticated: Download printable invoice HTML
 */
paymentRouter.get('/payments/invoices/:id/download', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const html = await paymentService.getInvoiceHtml(req.user!.id, req.params.id || '');
    res.setHeader('Content-Type', 'text/html');
    res.send(html);
  } catch (err) {
    next(err);
  }
});

/**
 * Authenticated: Cancel active subscription
 */
paymentRouter.post('/payments/cancel-subscription', requireAuth, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await paymentService.cancelSubscription(req.user!.id);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ─── Admin Payment & Plan Endpoints (Super Admin & Payment Admin) ─────────────

export const adminPaymentRouter = Router();
const requirePaymentAdmin = [
  requireAdminAuth,
  requireAdminRole(ADMIN_ROLES.SUPER_ADMIN, ADMIN_ROLES.PAYMENT_ADMIN),
];

adminPaymentRouter.get('/plans', ...requirePaymentAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const plans = await paymentService.adminListPlans();
    res.json({ success: true, data: plans });
  } catch (err) {
    next(err);
  }
});

adminPaymentRouter.put('/plans/:id', ...requirePaymentAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const updated = await paymentService.adminUpdatePlan(req.params.id || '', req.body);
    res.json({ success: true, message: 'Plan updated successfully', data: updated });
  } catch (err) {
    next(err);
  }
});

adminPaymentRouter.get('/payments', ...requirePaymentAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string, 10) || 1;
    const limit = parseInt(req.query.limit as string, 10) || 20;
    const status = req.query.status as string | undefined;

    const result = await paymentService.adminListPayments(page, limit, status);
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

adminPaymentRouter.post('/payments/:id/refund', ...requirePaymentAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { reason, amountInr } = RefundSchema.parse(req.body);
    const result = await paymentService.adminRefundPayment(
      req.adminUser!.id,
      req.params.id || '',
      reason,
      amountInr
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

adminPaymentRouter.get('/payments/revenue-summary', ...requirePaymentAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const summary = await paymentService.adminGetRevenueSummary();
    res.json({ success: true, data: summary });
  } catch (err) {
    next(err);
  }
});
