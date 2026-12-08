import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService, DashboardMetrics } from '../../services/adminService.js';
import { api } from '../../services/api.js';

export const AdminDashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [overview, setOverview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = () => {
    setLoading(true);
    Promise.all([
      adminService.getMetrics(),
      api.get('/admin/interactions/overview').then((r) => r.data?.data).catch(() => null),
    ])
      .then(([m, ov]) => {
        setMetrics(m);
        setOverview(ov);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  if (loading && !metrics) {
    return (
      <div className="flex items-center justify-center p-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-rose-500"></div>
      </div>
    );
  }

  if (error && !metrics) {
    return (
      <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-sm">
        Failed to load dashboard metrics: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Trust & Safety Operations</h2>
          <p className="text-xs text-slate-500 mt-1">
            Real-time platform health, review queues, and moderation audit overview.
          </p>
        </div>
        <button
          onClick={fetchMetrics}
          className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-[#C81E3D] rounded-lg text-xs font-semibold border border-rose-200 flex items-center space-x-1.5 transition-colors"
        >
          <span>🔄</span>
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* Pending Profiles Card */}
        <Link
          to="/admin/profiles"
          className="bg-white p-5 rounded-2xl border border-amber-200 hover:border-amber-400 shadow-sm transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
              Pending Profiles
            </span>
            <span className="text-xl">👤</span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {metrics?.profiles.pendingApproval ?? 0}
          </div>
          <p className="text-xs text-slate-500 mt-1 group-hover:text-amber-700">
            Awaiting manual approval →
          </p>
        </Link>

        {/* Safety Reports Card */}
        <Link
          to="/admin/reports"
          className="bg-white p-5 rounded-2xl border border-purple-200 hover:border-purple-400 shadow-sm transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
              Pending Reports
            </span>
            <span className="text-xl">🛡️</span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {metrics?.trustAndSafety.pendingReports ?? 0}
          </div>
          <p className="text-xs text-slate-500 mt-1 group-hover:text-purple-700">
            Action user safety reports →
          </p>
        </Link>

        {/* Support Tickets Card */}
        <Link
          to="/admin/support"
          className="bg-white p-5 rounded-2xl border border-blue-200 hover:border-blue-400 shadow-sm transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
              Open Tickets
            </span>
            <span className="text-xl">🎫</span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-slate-900">
            {metrics?.trustAndSafety.openTickets ?? 0}
          </div>
          <p className="text-xs text-slate-500 mt-1 group-hover:text-blue-700">
            Support & Grievances →
          </p>
        </Link>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* User Account Breakdown */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center space-x-2">
            <span>👥</span>
            <span>User Accounts</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Total Registered</span>
              <span className="font-semibold text-slate-900">{metrics?.users.total ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Active Accounts</span>
              <span className="font-semibold text-emerald-600">{metrics?.users.active ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Verified (Level 2+)</span>
              <span className="font-semibold text-blue-600">{metrics?.users.verified ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Profile Lifecycle */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center space-x-2">
            <span>📝</span>
            <span>Profile Lifecycle</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Active Published</span>
              <span className="font-semibold text-emerald-600">{metrics?.profiles.active ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Pending Approval</span>
              <span className="font-semibold text-amber-600">{metrics?.profiles.pendingApproval ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Rejected (Needs fixes)</span>
              <span className="font-semibold text-rose-600">{metrics?.profiles.rejected ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Community Interactions */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center space-x-2">
            <span>💬</span>
            <span>Engagement & Match</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Total Interests Sent</span>
              <span className="font-semibold text-slate-900">{metrics?.interactions.interests ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-500">Active Connections</span>
              <span className="font-semibold text-emerald-600">{metrics?.interactions.connections ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-500">Conversations</span>
              <span className="font-semibold text-purple-600">{metrics?.interactions.conversations ?? 0}</span>
            </div>
          </div>
        </div>
      </div>

      {overview && (
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Interests &amp; Connections (Metadata Only)</h3>
              <p className="text-xs text-slate-500">Message bodies are never accessible to admins.</p>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-slate-700">
              <span>Total Interests: <strong className="text-slate-900">{overview.counts.totalInterests}</strong></span>
              <span>Pending: <strong className="text-slate-900">{overview.counts.pendingInterests}</strong></span>
              <span>Accepted: <strong className="text-slate-900">{overview.counts.acceptedInterests}</strong></span>
              <span>Active Connections: <strong className="text-slate-900">{overview.counts.activeConnections}</strong></span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
