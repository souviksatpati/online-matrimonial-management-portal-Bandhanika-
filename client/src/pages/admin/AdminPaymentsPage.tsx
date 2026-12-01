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
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>💳</span> Payments & Subscriptions
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Financial oversight, Razorpay transaction records, refunds, and live plan tariffs.
          </p>
        </div>
        <button
          onClick={loadData}
          disabled={loading}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition"
        >
          {loading ? 'Refreshing...' : 'Refresh Records'}
        </button>
      </div>

      {actionSuccess && (
        <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-800 text-emerald-300 text-sm flex justify-between items-center">
          <span>{actionSuccess}</span>
          <button onClick={() => setActionSuccess(null)} className="text-emerald-400 hover:text-white font-bold ml-4">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-800 text-rose-300 text-sm">
          {error}
        </div>
      )}

      {/* Revenue Metric Cards */}
      {revenue && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Gross Revenue</span>
            <p className="text-2xl font-extrabold text-emerald-400 mt-1">
              ₹{revenue.grossRevenueInr.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">{revenue.successfulTransactionsCount} completed payments</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Refunds Issued</span>
            <p className="text-2xl font-extrabold text-rose-400 mt-1">
              ₹{revenue.totalRefundedInr.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">Admin processed refunds</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Net Revenue</span>
            <p className="text-2xl font-extrabold text-amber-300 mt-1">
              ₹{revenue.netRevenueInr.toLocaleString('en-IN')}
            </p>
            <p className="text-xs text-slate-500 mt-1">Net collected post refunds</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-wider">Active Memberships</span>
            <p className="text-2xl font-extrabold text-blue-400 mt-1">
              {revenue.activeSubscriptionsCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Silver / Gold / Platinum</p>
          </div>
        </div>
      )}

      {/* Plans Config Overview */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <h2 className="text-lg font-bold text-white mb-3">Live Membership Tiers</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {plans.map((p) => (
            <div key={p.id} className="bg-slate-950 border border-slate-800 rounded-lg p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-200">{p.name}</span>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-amber-300">
                  {p.code}
                </span>
              </div>
              <div className="text-xl font-extrabold text-white">
                ₹{p.priceInr} <span className="text-xs text-slate-400 font-normal">/ {p.durationDays} days</span>
              </div>
              <ul className="text-xs text-slate-400 space-y-1 pt-2 border-t border-slate-800">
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
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 overflow-hidden">
        <h2 className="text-lg font-bold text-white mb-4">Transaction Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="text-xs uppercase bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Order / Payment ID</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-slate-850/50 transition">
                    <td className="px-4 py-3 font-mono text-xs">
                      <div>{(tx as any).gatewayOrderId || tx.orderId || 'N/A'}</div>
                      <div className="text-slate-500">{(tx as any).gatewayPaymentId || tx.paymentId || 'Pending'}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-white">{(tx as any).plan?.name || tx.planName || 'Membership'}</span>
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-400">₹{tx.amountInr}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-semibold ${
                          tx.status === 'captured'
                            ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                            : tx.status === 'refunded'
                            ? 'bg-amber-950 text-amber-300 border border-amber-800'
                            : tx.status === 'failed'
                            ? 'bg-rose-950 text-rose-300 border border-rose-800'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-400">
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
                          className="px-2.5 py-1 bg-rose-950 hover:bg-rose-900 border border-rose-800 text-rose-300 text-xs font-medium rounded transition"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Issue Payment Refund</h3>
            <p className="text-xs text-slate-400">
              Refunding will immediately roll back user entitlements to Free plan and log an immutable audit entry.
            </p>

            <form onSubmit={handleProcessRefund} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Transaction</label>
                <input
                  type="text"
                  disabled
                  value={`#${selectedTx.id} - ₹${selectedTx.amountInr}`}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded text-slate-400 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Refund Amount (₹)</label>
                <input
                  type="number"
                  max={selectedTx.amountInr}
                  min={1}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded text-white text-xs font-mono"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Reason for Refund *</label>
                <textarea
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  placeholder="e.g., Accidental duplicate order requested by applicant"
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded text-white text-xs"
                  rows={3}
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium rounded transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingRefund}
                  className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium rounded transition disabled:opacity-50"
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
