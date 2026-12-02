import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { paymentApiService, MembershipPlanItem, EntitlementUsageData } from '../../services/paymentService.js';
import { useAuth } from '../../context/AuthContext.js';

export const PlansPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [plans, setPlans] = useState<MembershipPlanItem[]>([]);
  const [usage, setUsage] = useState<EntitlementUsageData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<MembershipPlanItem | null>(null);
  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [checkoutResult, setCheckoutResult] = useState<{ success: boolean; message: string; invoiceNumber?: string } | null>(null);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [plansData, usageData] = await Promise.all([
        paymentApiService.getPlans(),
        user ? paymentApiService.getUsageMeter().catch(() => null) : null,
      ]);
      setPlans(plansData);
      setUsage(usageData);
    } catch (err: any) {
      setError(err.message || 'Failed to load membership plans');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectPlan = (plan: MembershipPlanItem) => {
    if (!user) {
      navigate('/login?redirect=/plans');
      return;
    }
    if (plan.priceInr <= 0) return;
    setSelectedPlan(plan);
    setCheckoutResult(null);
    setCheckoutModalOpen(true);
  };

  const handleCheckout = async () => {
    if (!selectedPlan) return;
    setProcessing(true);
    setError(null);
    try {
      const order = await paymentApiService.createOrder(selectedPlan.id);

      // In mock development mode or if mock gateway returned
      if (order.gateway === 'MOCK') {
        const mockPaymentId = `pay_mock_${Date.now()}`;
        const mockSig = `mock_sig_${order.orderId}_${mockPaymentId}`;
        const result = await paymentApiService.verifyPayment(order.orderId, mockPaymentId, mockSig);
        setCheckoutResult({
          success: true,
          message: result.message,
          invoiceNumber: result.invoiceNumber,
        });
        await loadData();
      } else {
        // Razorpay SDK popup if loaded
        const options = {
          key: order.keyId,
          amount: order.amountInr * 100,
          currency: order.currency,
          name: 'Bandhanika',
          description: `${selectedPlan.name} Subscription`,
          order_id: order.orderId,
          handler: async (response: any) => {
            try {
              const result = await paymentApiService.verifyPayment(
                response.razorpay_order_id,
                response.razorpay_payment_id,
                response.razorpay_signature
              );
              setCheckoutResult({
                success: true,
                message: result.message,
                invoiceNumber: result.invoiceNumber,
              });
              await loadData();
            } catch (vErr: any) {
              setCheckoutResult({ success: false, message: vErr.message || 'Verification failed.' });
            }
          },
          prefill: {
            name: user?.fullName,
            email: user?.email,
          },
          theme: { color: '#C81E3D' },
        };
        const rzp = new (window as any).Razorpay(options);
        rzp.open();
      }
    } catch (err: any) {
      setCheckoutResult({ success: false, message: err.message || 'Order creation failed.' });
    } finally {
      setProcessing(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#C81E3D]"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#C81E3D] bg-rose-50 px-3 py-1 rounded-full border border-rose-200">
            Transparent Memberships (D4)
          </span>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-gray-900">
            Find Your Match With Dignity & Clarity
          </h1>
          <p className="text-sm text-gray-600">
            Core mutual-consent chat and all safety features stay 100% free forever. Paid plans only raise daily limits and provide advanced filters. No hidden auto-renew, no surprise charges.
          </p>
        </div>

        {error && (
          <div className="max-w-3xl mx-auto p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm">
            {error}
          </div>
        )}

        {/* Usage Meter Card (Logged-in applicants) */}
        {usage && (
          <div className="bg-white border border-rose-100 rounded-2xl p-6 shadow-sm max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-gray-100 gap-4">
              <div>
                <span className="text-xs text-gray-400 font-medium uppercase tracking-wider">Active Plan</span>
                <div className="flex items-center gap-3 mt-1">
                  <h3 className="text-xl font-bold text-gray-900">{usage.planName}</h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {usage.subscriptionStatus}
                  </span>
                </div>
              </div>
              {usage.daysRemaining !== null && (
                <div className="text-sm text-right">
                  <span className="text-xs text-gray-500">Validity Remaining:</span>
                  <p className="font-semibold text-gray-900">{usage.daysRemaining} Days (expires {new Date(usage.expiresAt!).toLocaleDateString('en-IN')})</p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-5">
              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Daily Interests</span>
                  <span className="font-semibold text-gray-900">{usage.dailyInterests.used} / {usage.dailyInterests.limit}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-[#C81E3D] h-2 rounded-full"
                    style={{ width: `${Math.min(100, (usage.dailyInterests.used / usage.dailyInterests.limit) * 100)}%` }}
                  ></div>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">{usage.dailyInterests.remaining} remaining today</p>
              </div>

              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Pending Requests</span>
                  <span className="font-semibold text-gray-900">{usage.pendingInterests.used} / {usage.pendingInterests.limit}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-amber-500 h-2 rounded-full"
                    style={{ width: `${Math.min(100, (usage.pendingInterests.used / usage.pendingInterests.limit) * 100)}%` }}
                  ></div>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">{usage.pendingInterests.remaining} capacity open</p>
              </div>

              <div>
                <div className="flex justify-between text-xs text-gray-600 mb-1">
                  <span>Daily Profile Views</span>
                  <span className="font-semibold text-gray-900">{usage.dailyProfileViews.used} / {usage.dailyProfileViews.limit}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2">
                  <div
                    className="bg-indigo-500 h-2 rounded-full"
                    style={{ width: `${Math.min(100, (usage.dailyProfileViews.used / usage.dailyProfileViews.limit) * 100)}%` }}
                  ></div>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">{usage.dailyProfileViews.remaining} views remaining today</p>
              </div>
            </div>
          </div>
        )}

        {/* Plans Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {plans.map((plan) => {
            const isCurrent = usage?.planCode === plan.code;
            const isPopular = plan.code === 'GOLD';

            return (
              <div
                key={plan.id}
                className={`relative rounded-3xl p-6 flex flex-col justify-between transition border ${
                  isPopular
                    ? 'order-first lg:order-none bg-white border-[#C81E3D] shadow-xl ring-2 ring-[#C81E3D]'
                    : 'bg-white border-gray-200 hover:border-gray-300 shadow-sm'
                }`}
              >
                {isPopular && (
                  <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 bg-[#C81E3D] text-white text-[11px] font-bold rounded-full uppercase tracking-wider shadow">
                    Most Popular
                  </span>
                )}

                <div className="space-y-4">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                    <p className="text-xs text-gray-500 mt-1 min-h-[32px]">{plan.description}</p>
                  </div>

                  <div className="pt-2">
                    <span className="text-3xl font-extrabold text-gray-900">
                      ₹{plan.priceInr.toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-gray-500 ml-1">
                      {plan.durationDays > 0 ? `/ ${plan.durationDays} days` : 'forever free'}
                    </span>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-gray-100 text-xs text-gray-600">
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><b>{plan.dailyInterestLimit}</b> daily interest requests</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><b>{plan.pendingInterestLimit}</b> active pending requests</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="text-emerald-600 font-bold">✓</span>
                      <span><b>{plan.dailyProfileViewLimit}</b> daily profile views</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={plan.advancedFilters ? 'text-emerald-600 font-bold' : 'text-gray-300'}>
                        {plan.advancedFilters ? '✓' : '✕'}
                      </span>
                      <span className={plan.advancedFilters ? 'text-gray-800' : 'text-gray-400'}>
                        Advanced career & lifestyle filters
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={plan.featuredPlacement ? 'text-emerald-600 font-bold' : 'text-gray-300'}>
                        {plan.featuredPlacement ? '✓' : '✕'}
                      </span>
                      <span className={plan.featuredPlacement ? 'text-gray-800' : 'text-gray-400'}>
                        Featured recommendation spotlight
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <span className={plan.prioritySupport ? 'text-emerald-600 font-bold' : 'text-gray-300'}>
                        {plan.prioritySupport ? '✓' : '✕'}
                      </span>
                      <span className={plan.prioritySupport ? 'text-gray-800' : 'text-gray-400'}>
                        Priority customer care
                      </span>
                    </li>
                    <li className="flex items-center gap-2 text-emerald-700">
                      <span className="font-bold">✓</span>
                      <span>Free mutual-consent chat & safety tools</span>
                    </li>
                  </ul>
                </div>

                <div className="pt-6">
                  {isCurrent ? (
                    <button
                      disabled
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-gray-100 text-gray-500 cursor-default"
                    >
                      Current Plan
                    </button>
                  ) : plan.priceInr <= 0 ? (
                    <button
                      disabled
                      className="w-full py-2.5 px-4 rounded-xl text-xs font-semibold border border-gray-200 text-gray-500"
                    >
                      Default Plan
                    </button>
                  ) : (
                    <button
                      onClick={() => handleSelectPlan(plan)}
                      className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold shadow-sm transition ${
                        isPopular
                          ? 'bg-[#C81E3D] hover:bg-[#b01a35] text-white'
                          : 'bg-neutral-900 hover:bg-neutral-800 text-white'
                      }`}
                    >
                      Upgrade to {plan.name}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Safety & Honest Pricing Guarantee (D4) */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-xs text-amber-800 space-y-2 max-w-4xl mx-auto">
          <h4 className="font-bold text-amber-900 flex items-center gap-2">
            <span>🛡️</span> Bandhanika Honest Pricing Charter (D4)
          </h4>
          <p>
            • <b>No auto-renew surprises:</b> Your card will never be charged automatically. When your subscription ends, your profile simply returns to the free plan.
          </p>
          <p>
            • <b>Core safety is never paywalled:</b> Text chat after mutual acceptance, photo privacy, reporting, blocking, and grievance support remain free for all members.
          </p>
          <p>
            • <b>Need receipts?</b> Official GST invoices are automatically generated and available anytime under <a href="/payment-history" className="underline font-semibold">Payment History</a>.
          </p>
        </div>
      </div>

      {/* Checkout Modal */}
      {checkoutModalOpen && selectedPlan && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in fade-in zoom-in-95">
            {!checkoutResult ? (
              <>
                <div className="flex justify-between items-start border-b pb-4">
                  <div>
                    <span className="text-xs font-semibold text-gray-400 uppercase">Order Summary</span>
                    <h3 className="text-xl font-bold text-gray-900">{selectedPlan.name}</h3>
                  </div>
                  <button
                    onClick={() => setCheckoutModalOpen(false)}
                    className="text-gray-400 hover:text-gray-600 text-xl font-bold"
                  >
                    ×
                  </button>
                </div>

                <div className="space-y-3 bg-neutral-50 p-4 rounded-xl text-xs">
                  <div className="flex justify-between text-gray-600">
                    <span>Base Subscription ({selectedPlan.durationDays} Days)</span>
                    <span className="font-semibold text-gray-900">₹{Math.round(selectedPlan.priceInr / 1.18)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>GST (18% Statutory Rate)</span>
                    <span className="font-semibold text-gray-900">₹{selectedPlan.priceInr - Math.round(selectedPlan.priceInr / 1.18)}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between text-sm font-bold text-gray-900">
                    <span>Total Payable</span>
                    <span className="text-[#C81E3D] text-base">₹{selectedPlan.priceInr.toLocaleString('en-IN')}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={handleCheckout}
                    disabled={processing}
                    className="w-full py-3 bg-[#C81E3D] hover:bg-[#b01a35] text-white font-semibold text-sm rounded-xl shadow transition"
                  >
                    {processing ? 'Processing Secure Checkout...' : `Pay ₹${selectedPlan.priceInr} Securely`}
                  </button>
                  <p className="text-[11px] text-gray-400 text-center">
                    🔒 Secured by 256-bit encryption. UPI, Cards & NetBanking accepted.
                  </p>
                </div>
              </>
            ) : (
              <div className="text-center space-y-4 py-4">
                <div className="text-4xl">{checkoutResult.success ? '🎉' : '⚠️'}</div>
                <h3 className={`text-xl font-bold ${checkoutResult.success ? 'text-emerald-700' : 'text-rose-700'}`}>
                  {checkoutResult.success ? 'Subscription Activated!' : 'Payment Failed'}
                </h3>
                <p className="text-xs text-gray-600">{checkoutResult.message}</p>
                {checkoutResult.invoiceNumber && (
                  <p className="text-xs font-mono bg-neutral-50 py-1.5 px-3 rounded border text-gray-700">
                    Invoice: {checkoutResult.invoiceNumber}
                  </p>
                )}
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    onClick={() => {
                      setCheckoutModalOpen(false);
                      navigate('/payment-history');
                    }}
                    className="px-4 py-2 bg-neutral-900 text-white rounded-xl text-xs font-semibold"
                  >
                    View Invoice & History
                  </button>
                  <button
                    onClick={() => setCheckoutModalOpen(false)}
                    className="px-4 py-2 border rounded-xl text-xs font-semibold text-gray-700"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
