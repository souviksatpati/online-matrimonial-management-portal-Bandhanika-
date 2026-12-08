import React, { useEffect, useState } from 'react';
import { paymentService, PaymentTransaction, MembershipPlan } from '../../services/paymentService.js';

interface RevenueSummary {
  grossRevenueInr: number;
  totalRefundedInr: number;
  netRevenueInr: number;
  activeSubscriptionsCount: number;
  successfulTransactionsCount: number;
}

export const AdminPaymentsPage: React.FC = () => {
  const [plans, setPlans] = useState<MembershipPlan[]>([]);
  const [revenue, setRevenue] = useState<RevenueSummary | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedTx, setSelectedTx] = useState<PaymentTransaction | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundAmount, setRefundAmount] = useState<number>(0);
  const [submittingRefund, setSubmittingRefund] = useState(false);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [plansRes, revRes, txRes] = await Promise.all([
        paymentService.getPlans(),
        paymentService.adminGetRevenueSummary(),
        paymentService.adminListPayments(1, 50),
      ]);
      setPlans(plansRes);
      setRevenue(revRes);
      setTransactions(txRes.transactions);
    } catch (err: any) {
      setError(err?.response?.data?.message || err.message || 'Failed to load financial records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleOpenRefund = (tx: PaymentTransaction) => {
    setSelectedTx(tx);
    setRefundAmount(tx.amountInr);
    setRefundReason('');
  };

  const handleProcessRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTx) return;
    if (!refundReason.trim()) {
      alert('Please provide a specific business reason for this refund.');
      return;
    }
    setSubmittingRefund(true);
    try {
      await paymentService.adminRefund(
        selectedTx.id,
        refundReason.trim(),
        refundAmount
      );
      setActionSuccess(`Refund processed successfully for transaction #${selectedTx.id}`);
      setSelectedTx(null);
      await loadData();
    } catch (err: any) {
      alert(err?.response?.data?.message || err.message || 'Refund failed');
    } finally {
      setSubmittingRefund(false);
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <span>💳</span> Payments & Subscriptions
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Financial oversight, Razorpay transaction records, refunds, and live plan tariffs.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-[#C81E3D] text-xs font-semibold rounded-lg border border-rose-200 transition"
        >
          {loading ? 'Refreshing...' : 'Refresh Records'}
        </button>
      </div>

      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex justify-between items-center">
          <span>{actionSuccess}</span>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-700 hover:text-emerald-900 font-bold ml-4">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* Revenue Metric Cards */}
      {revenue && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Gross Revenue</span>
            <p className="text-2xl font-extrabold text-emerald-600 mt-1">
              ₹{revenue.grossRevenueInr.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">{revenue.successfulTransactionsCount} completed payments</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Refunds Issued</span>
            <p className="text-2xl font-extrabold text-rose-600 mt-1">
              ₹{revenue.totalRefundedInr.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">Admin processed refunds</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Net Revenue</span>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">
              ₹{revenue.netRevenueInr.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">Net collected post refunds</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Active Memberships</span>
            <p className="text-2xl font-extrabold text-blue-600 mt-1">
              {revenue.activeSubscriptionsCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Silver / Gold / Platinum</p>
          </div>
        </div>
      )}

      {/* Plans Config Overview */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-3">Live Membership Tiers</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((p) => (
            <div key={p.id} className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{p.name}</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700">
                  {p.code}
                </span>
              </div>
              <div className="text-xl font-extrabold text-slate-900">
                ₹{p.priceInr} <span className="text-xs text-slate-500 font-normal">/ {p.durationDays} days</span>
              </div>
              <ul className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-200">
                <li>• Daily interests: {p.dailyInterestLimit}</li>
                <li>• Pending capacity: {p.pendingInterestLimit}</li>
                <li>• Profile views: {p.dailyProfileViewLimit}</li>
                <li>• Advanced filters: {p.advancedFilters ? 'Yes' : 'No'}</li>
                <li>• Featured profile: {p.featuredPlacement ? 'Yes' : 'No'}</li>
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 overflow-hidden shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-4">Transaction Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Order / Payment ID</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3 font-mono text-xs">
                      <div className="text-slate-900">{(tx as any).gatewayOrderId || tx.orderId || 'N/A'}</div>
                      <div className="text-slate-500">{(tx as any).gatewayPaymentId || tx.paymentId || 'Pending'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-900">{(tx as any).plan?.name || tx.planName || 'Membership'}</span>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-600">₹{tx.amountInr}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          tx.status === 'captured'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : tx.status === 'refunded'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : tx.status === 'failed'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {tx.status === 'captured' && (
                        <button
                          onClick={() => handleOpenRefund(tx)}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-medium rounded transition"
                        >
                          Refund
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Refund Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-slate-900">Issue Payment Refund</h3>
            <p className="text-xs text-slate-500">
              Refunding will immediately roll back user entitlements to Free plan and log an immutable audit entry.
            </p>

            <form onSubmit={handleProcessRefund} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Transaction</label>
                <input
                  type="text"
                  disabled
                  value={`#${selectedTx.id} - ₹${selectedTx.amountInr}`}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded text-slate-500 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Refund Amount (₹)</label>
                <input
                  type="number"
                  max={selectedTx.amountInr}
                  min={1}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 text-xs font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason for Refund *</label>
                <textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g., Accidental duplicate order requested by applicant"
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded text-slate-900 text-xs"
                  rows={3}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium rounded transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRefund}
                  className="px-4 py-2 bg-[#C81E3D] hover:bg-[#a81832] text-white text-xs font-medium rounded transition disabled:opacity-50"
                >
                  {submittingRefund ? 'Processing...' : 'Confirm Refund'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
