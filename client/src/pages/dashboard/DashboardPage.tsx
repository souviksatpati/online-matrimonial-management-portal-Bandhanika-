import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext.js';
import { api } from '../../services/api.js';
import { SessionInfo } from '../../types/auth.js';
import { ShieldCheck, ShieldAlert, Smartphone, Laptop, Trash2, LogOut, CheckCircle2, Clock } from 'lucide-react';
import { Alert } from '../../components/ui/Alert.js';

export const DashboardPage: React.FC = () => {
  const { user, logout } = useAuth();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);

  const fetchSessions = async () => {
    try {
      setLoadingSessions(true);
      const res = await api.get('/auth/sessions');
      if (res.data.success) {
        setSessions(res.data.data);
      }
    } catch {
      // Ignore
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleRevokeSession = async (sessionId: string) => {
    try {
      const res = await api.delete(`/auth/sessions/${sessionId}`);
      if (res.data.success) {
        setSessionMsg('Session revoked successfully.');
        fetchSessions();
      }
    } catch {
      // Ignore
    }
  };

  const handleRevokeAll = async () => {
    try {
      await api.delete('/auth/sessions');
      await logout();
    } catch {
      // Ignore
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Welcome Banner */}
      <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <div className="flex items-center gap-2.5 mb-1.5">
            <h1 className="text-2xl font-bold text-slate-900">Welcome, {user.fullName}</h1>
            {user.verificationLevel >= 1 ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Contact Verified</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                <span>Unverified</span>
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 font-mono">
            Matrimony ID: <span className="font-semibold text-slate-800">{user.matrimonyId}</span> • Account Status: <span className="capitalize font-semibold text-slate-800">{user.accountStatus.replace('_', ' ')}</span>
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
          >
            <LogOut className="w-4 h-4 text-slate-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Verification Level Card */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <h2 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-rose-600" />
          <span>Section 4.4 Verification Status</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
            <CheckCircle2 className={`w-5 h-5 mt-0.5 ${user.emailVerified ? 'text-emerald-600' : 'text-slate-400'}`} />
            <div>
              <p className="font-semibold text-slate-800">Email Verification</p>
              <p className="text-xs text-slate-500">{user.email}</p>
              <span className={`inline-block mt-1 text-xs font-medium ${user.emailVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                {user.emailVerified ? 'Verified' : 'Pending Verification'}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
            <CheckCircle2 className={`w-5 h-5 mt-0.5 ${user.mobileVerified ? 'text-emerald-600' : 'text-slate-400'}`} />
            <div>
              <p className="font-semibold text-slate-800">Mobile Verification</p>
              <p className="text-xs text-slate-500">{user.mobile}</p>
              <span className={`inline-block mt-1 text-xs font-medium ${user.mobileVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                {user.mobileVerified ? 'Verified' : 'Pending Verification'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Active Sessions & Security Settings */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Laptop className="w-5 h-5 text-rose-600" />
              <span>Active Sessions & Devices</span>
            </h2>
            <p className="text-xs text-slate-500">
              Manage devices signed into your account. HttpOnly, SameSite cookie sessions.
            </p>
          </div>

          <button
            onClick={handleRevokeAll}
            className="text-xs font-medium text-rose-600 hover:text-rose-700 hover:underline flex items-center gap-1"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Sign Out of All Other Devices</span>
          </button>
        </div>

        {sessionMsg && <div className="mb-4"><Alert type="success" message={sessionMsg} /></div>}

        {loadingSessions ? (
          <p className="text-sm text-slate-500 py-4 text-center">Loading active devices...</p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
            {sessions.map((sess) => (
              <div key={sess.id} className="p-4 flex items-center justify-between gap-4 bg-white hover:bg-slate-50 transition">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-slate-100 text-slate-600 rounded-lg">
                    {sess.deviceInfo?.userAgent?.includes('Mobile') ? (
                      <Smartphone className="w-5 h-5" />
                    ) : (
                      <Laptop className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-slate-800 line-clamp-1 max-w-sm sm:max-w-md">
                        {sess.deviceInfo?.userAgent || 'Standard Browser Session'}
                      </p>
                      {sess.isCurrent && (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                          CURRENT
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>Last active: {new Date(sess.lastActiveAt).toLocaleString()}</span>
                    </p>
                  </div>
                </div>

                {!sess.isCurrent && (
                  <button
                    onClick={() => handleRevokeSession(sess.id)}
                    className="text-xs font-medium text-rose-600 hover:text-rose-800 p-2 hover:bg-rose-50 rounded"
                    title="Revoke session"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Roadmap Phase 1 Note */}
      <div className="p-5 rounded-xl bg-rose-50 border border-rose-100 text-slate-700 text-sm">
        <h3 className="font-semibold text-rose-900 mb-1">Phase 1: Foundation & Authentication Complete</h3>
        <p className="text-xs text-rose-800 leading-relaxed">
          You are authenticated under PRD Section 3 Step 1 and Section 17.1. In Phase 2, the multi-step profile builder, photo uploads, and partner preferences will unlock. Profile discovery, mutual consent matching, and secure in-app messaging are strictly restricted to subsequent phases per the product roadmap.
        </p>
      </div>
    </div>
  );
};

