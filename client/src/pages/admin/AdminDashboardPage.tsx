import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService, DashboardMetrics } from '../../services/adminService.js';

export const AdminDashboardPage: React.FC = () => {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchMetrics = () => {
    setLoading(true);
    adminService
      .getMetrics()
      .then(setMetrics)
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
      <div className="p-4 bg-rose-950/80 border border-rose-800 rounded-lg text-rose-200">
        Failed to load dashboard metrics: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-850 p-6 rounded-xl border border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Trust & Safety Operations</h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time platform health, review queues, and moderation audit overview.
          </p>
        </div>
        <button
          onClick={fetchMetrics}
          className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-medium border border-slate-700 flex items-center space-x-1.5 transition-colors"
        >
          <span>🔄</span>
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Pending Profiles Card */}
        <Link
          to="/admin/profiles"
          className="bg-slate-900 p-5 rounded-xl border border-amber-900/40 hover:border-amber-600 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Pending Profiles
            </span>
            <span className="text-xl">👤</span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-white">
            {metrics?.profiles.pendingApproval ?? 0}
          </div>
          <p className="text-xs text-slate-400 mt-1 group-hover:text-amber-300">
            Awaiting manual approval →
          </p>
        </Link>

        {/* Photo Moderation Card */}
        <Link
          to="/admin/photos"
          className="bg-slate-900 p-5 rounded-xl border border-rose-900/40 hover:border-rose-600 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-400">
              Photo Queue
            </span>
            <span className="text-xl">🖼️</span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-white">
            {metrics?.profiles.pendingPhotos ?? 0}
          </div>
          <p className="text-xs text-slate-400 mt-1 group-hover:text-rose-300">
            Awaiting photo scan review →
          </p>
        </Link>

        {/* Safety Reports Card */}
        <Link
          to="/admin/reports"
          className="bg-slate-900 p-5 rounded-xl border border-purple-900/40 hover:border-purple-600 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-400">
              Pending Reports
            </span>
            <span className="text-xl">🛡️</span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-white">
            {metrics?.trustAndSafety.pendingReports ?? 0}
          </div>
          <p className="text-xs text-slate-400 mt-1 group-hover:text-purple-300">
            Action user safety reports →
          </p>
        </Link>

        {/* Support Tickets Card */}
        <Link
          to="/admin/support"
          className="bg-slate-900 p-5 rounded-xl border border-blue-900/40 hover:border-blue-600 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Open Tickets
            </span>
            <span className="text-xl">🎫</span>
          </div>
          <div className="mt-3 text-3xl font-extrabold text-white">
            {metrics?.trustAndSafety.openTickets ?? 0}
          </div>
          <p className="text-xs text-slate-400 mt-1 group-hover:text-blue-300">
            Support & Grievances →
          </p>
        </Link>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* User Account Breakdown */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
          <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center space-x-2">
            <span>👥</span>
            <span>User Accounts</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-400">Total Registered</span>
              <span className="font-semibold text-white">{metrics?.users.total ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-400">Active Accounts</span>
              <span className="font-semibold text-emerald-400">{metrics?.users.active ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Verified (Level 2+)</span>
              <span className="font-semibold text-blue-400">{metrics?.users.verified ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Profile Lifecycle */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
          <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center space-x-2">
            <span>📝</span>
            <span>Profile Lifecycle</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-400">Active Published</span>
              <span className="font-semibold text-emerald-400">{metrics?.profiles.active ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-400">Pending Approval</span>
              <span className="font-semibold text-amber-400">{metrics?.profiles.pendingApproval ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Rejected (Needs fixes)</span>
              <span className="font-semibold text-rose-400">{metrics?.profiles.rejected ?? 0}</span>
            </div>
          </div>
        </div>

        {/* Community Interactions */}
        <div className="bg-slate-900 p-5 rounded-xl border border-slate-800">
          <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center space-x-2">
            <span>💬</span>
            <span>Engagement & Match</span>
          </h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-400">Total Interests Sent</span>
              <span className="font-semibold text-white">{metrics?.interactions.interests ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-800">
              <span className="text-slate-400">Active Connections</span>
              <span className="font-semibold text-emerald-400">{metrics?.interactions.connections ?? 0}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-400">Conversations</span>
              <span className="font-semibold text-purple-400">{metrics?.interactions.conversations ?? 0}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
