import React, { useEffect, useState } from 'react';
import { paymentApiService, PaymentTransactionItem, InvoiceItem } from '../../services/paymentService.js';
import { Link } from 'react-router-dom';

export const PaymentHistoryPage: React.FC = () => {
  const [activeSub, setActiveSub] = useState<any>(null);
  const [transactions, setTransactions] = useState<PaymentTransactionItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    loadHistory();
  }, []);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const data = await paymentApiService.getPaymentHistory();
      setActiveSub(data.activeSubscription);
      setTransactions(data.transactions);
      setInvoices(data.invoices);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to load payment history' });
    } finally {
      setLoading(false);
    }
  };

  const handleCancelSub = async () => {
    if (!window.confirm('Are you sure you want to cancel? You will keep your benefits until your current period ends.')) {
      return;
    }
    setCancelling(true);
    try {
      const res = await paymentApiService.cancelSubscription();
      setMessage({ type: 'success', text: res.message });
      await loadHistory();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Failed to cancel subscription' });
    } finally {
      setCancelling(false);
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
    <div className="min-h-screen bg-neutral-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Breadcrumb & Title */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
              <Link to="/plans" className="hover:underline">Plans</Link>
              <span>/</span>
              <span>Billing & History</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-gray-900">
              Payment & Subscription History
            </h1>
          </div>
          <Link
            to="/plans"
            className="px-4 py-2 bg-[#C81E3D] hover:bg-[#b01a35] text-white text-xs font-semibold rounded-xl shadow transition"
          >
            Browse Membership Plans
          </Link>
        </div>

        {message && (
          <div
            className={`p-4 rounded-xl text-xs font-medium ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Active Subscription Banner */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-3">Active Subscription Status</h2>
          {activeSub ? (
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold text-gray-900">{activeSub.planName}</span>
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    {activeSub.status}
                  </span>
                </div>
                <p className="text-xs text-gray-500">
                  Valid from {new Date(activeSub.startsAt).toLocaleDateString('en-IN')} to {new Date(activeSub.expiresAt).toLocaleDateString('en-IN')}
                </p>
                <p className="text-xs text-gray-500">
                  Auto-Renew: <span className="font-semibold text-gray-700">{activeSub.autoRenew ? 'Enabled' : 'Disabled (No surprise renewal)'}</span>
                </p>
              </div>
              {activeSub.status === 'ACTIVE' && (
                <button
                  onClick={handleCancelSub}
                  disabled={cancelling}
                  className="px-3.5 py-2 border border-rose-300 text-rose-700 hover:bg-rose-50 rounded-xl text-xs font-semibold transition"
                >
                  {cancelling ? 'Cancelling...' : 'Cancel Subscription'}
                </button>
              )}
            </div>
          ) : (
            <div className="text-center py-6 text-xs text-gray-500 space-y-2">
              <p>You are currently on the <b>Free Plan</b> with standard discovery limits.</p>
              <Link to="/plans" className="text-[#C81E3D] font-semibold hover:underline">
                Explore Premium Plans & Upgrades →
              </Link>
            </div>
          )}
        </div>

        {/* Invoices List */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-3">Tax Invoices (GST Compliant)</h2>
          {invoices.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-gray-400 font-semibold uppercase">
                    <th className="py-2.5">Invoice No</th>
                    <th className="py-2.5">Date</th>
                    <th className="py-2.5">Amount (INR)</th>
                    <th className="py-2.5">Tax (GST)</th>
                    <th className="py-2.5">Total</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-neutral-50/50">
                      <td className="py-3 font-mono font-medium text-gray-900">{inv.invoiceNumber}</td>
                      <td className="py-3 text-gray-500">{new Date(inv.issuedAt).toLocaleDateString('en-IN')}</td>
                      <td className="py-3 text-gray-600">₹{inv.amountInr}</td>
                      <td className="py-3 text-gray-600">₹{inv.taxInr}</td>
                      <td className="py-3 font-bold text-gray-900">₹{inv.totalInr}</td>
                      <td className="py-3 text-right">
                        <a
                          href={inv.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 border border-gray-300 rounded-lg text-xs font-medium text-gray-700 hover:bg-neutral-100 inline-block"
                        >
                          View / Print PDF
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-gray-400 text-center py-4">No invoices issued yet.</p>
          )}
        </div>

        {/* Transactions Table */}
        <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-gray-900 border-b pb-3">Payment Transactions</h2>
          {transactions.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b text-gray-400 font-semibold uppercase">
                    <th className="py-2.5">Order ID</th>
                    <th className="py-2.5">Plan</th>
                    <th className="py-2.5">Amount</th>
                    <th className="py-2.5">Gateway</th>
                    <th className="py-2.5">Status</th>
                    <th className="py-2.5 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-neutral-50/50">
                      <td className="py-3 font-mono text-gray-800">{tx.orderId}</td>
                      <td className="py-3 font-medium text-gray-900">{tx.planName}</td>
                      <td className="py-3 font-semibold text-gray-900">₹{tx.amountInr}</td>
                      <td className="py-3 text-gray-500 font-mono text-[11px]">{tx.gateway}</td>
                      <td className="py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            tx.status === 'SUCCESS'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : tx.status === 'REFUNDED'
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>
                      <td className="py-3 text-right text-gray-500">
                        {new Date(tx.createdAt).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-xs text-gray-400 text-center py-4">No transactions recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};
