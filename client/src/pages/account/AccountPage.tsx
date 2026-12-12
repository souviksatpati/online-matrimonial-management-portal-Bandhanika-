import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { api } from '../../services/api.js';
import { SessionInfo } from '../../types/auth.js';
import {
  ShieldCheck,
  ShieldAlert,
  Smartphone,
  Laptop,
  Trash2,
  CheckCircle2,
  Clock,
  ArrowLeft,
  User,
  LogOut,
  KeyRound,
  Eye,
  EyeOff,
} from 'lucide-react';
import { Alert } from '../../components/ui/Alert.js';

export const AccountPage: React.FC = () => {
  const { user, requestSignOut, checkAuth } = useAuth();
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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
      setSessionMsg('All other sessions revoked.');
      fetchSessions();
    } catch {
      // Ignore
    }
  };

  if (!user) return null;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 lg:px-8 space-y-6 text-left">
      {/* Navigation Breadcrumb */}
      <div className="flex items-center justify-between">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Dashboard</span>
        </Link>
        <span className="text-xs text-slate-400 font-mono">ID: {user.matrimonyId}</span>
      </div>

      {/* Account Header */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center font-bold text-lg shrink-0">
              <User className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900">Account &amp; Security</h1>
              <p className="text-xs text-slate-500">
                Manage your verified credentials, security sessions, and account protection.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={requestSignOut}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#C81E3D] hover:bg-[#b01633] text-white text-xs sm:text-sm font-bold transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
            <button
              type="button"
              onClick={handleRevokeAll}
              className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs sm:text-sm font-semibold transition"
            >
              Sign out of all other devices
            </button>
          </div>
        </div>
      </div>

      {/* Bandhanika Verification Status Card */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-rose-600" />
            <span>Bandhanika Verification Status</span>
          </h2>
          {user.verificationLevel >= 1 ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Email Verified (Level 1)</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
              <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
              <span>Unverified</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <CheckCircle2
              className={`w-5 h-5 mt-0.5 ${user.emailVerified ? 'text-emerald-600' : 'text-slate-400'}`}
            />
            <div>
              <p className="font-semibold text-slate-800">Email Verification</p>
              <p className="text-xs text-slate-500 font-mono">{user.email}</p>
              <span
                className={`inline-block mt-1 text-xs font-medium ${
                  user.emailVerified ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {user.emailVerified ? 'Verified' : 'Pending Verification'}
              </span>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <CheckCircle2
              className={`w-5 h-5 mt-0.5 ${user.mobileVerified ? 'text-emerald-600' : 'text-slate-400'}`}
            />
            <div>
              <p className="font-semibold text-slate-800">Mobile Verification</p>
              <p className="text-xs text-slate-500 font-mono">{user.mobile}</p>
              <span
                className={`inline-block mt-1 text-xs font-medium ${
                  user.mobileVerified ? 'text-emerald-600' : 'text-amber-600'
                }`}
              >
                {user.mobileVerified ? 'Verified' : 'Pending Verification'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Active Sessions & Security Settings */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Laptop className="w-5 h-5 text-rose-600" />
              <span>Active Sessions &amp; Devices</span>
            </h2>
            <p className="text-xs text-slate-500">
              Manage devices signed into your account. HttpOnly, SameSite secure sessions.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRevokeAll}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Sign Out of Other Devices</span>
          </button>
        </div>

        {sessionMsg && (
          <div className="mb-2">
            <Alert type="success" message={sessionMsg} />
          </div>
        )}

        {loadingSessions ? (
          <p className="text-sm text-slate-500 py-4 text-center">Loading active devices...</p>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className="p-4 flex items-center justify-between gap-4 bg-white hover:bg-slate-50 transition"
              >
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
                      <p className="text-sm font-semibold text-slate-800 line-clamp-1 max-w-sm">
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
                    type="button"
                    onClick={() => handleRevokeSession(sess.id)}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-800 p-2 hover:bg-rose-50 rounded"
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

      {/* Set or Change Password */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-rose-600" />
            <span>{user.hasPassword ? 'Change Sign-In Password' : 'Set a Sign-In Password'}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {user.hasPassword
              ? 'Update your backup password for email & password sign-in.'
              : 'Create a password (min 8 characters) so you can also sign in with your email if Google is unavailable.'}
          </p>
        </div>

        {pwMsg && <Alert type={pwMsg.type} message={pwMsg.text} />}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (newPassword.length < 8) {
              setPwMsg({ type: 'error', text: 'Password must be at least 8 characters long.' });
              return;
            }
            setPwSaving(true);
            setPwMsg(null);
            try {
              await api.post('/auth/set-password', { password: newPassword });
              setNewPassword('');
              await checkAuth();
              setPwMsg({ type: 'success', text: 'Password saved. You can now sign in with email and password.' });
            } catch (err: any) {
              setPwMsg({
                type: 'error',
                text: err?.response?.data?.error?.message || 'Failed to update password.',
              });
            } finally {
              setPwSaving(false);
            }
          }}
          className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end"
        >
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              New Password (min 8 characters)
            </label>
            <div className="relative">
              <input
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                minLength={8}
                placeholder="At least 8 characters (letters & numbers recommended)"
                className="w-full px-3.5 py-2.5 pr-10 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((p) => !p)}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
              >
                {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={pwSaving || newPassword.length < 8}
            className="min-h-[42px] px-5 py-2.5 rounded-xl bg-[#C81E3D] hover:bg-[#9F1239] text-white text-xs sm:text-sm font-bold disabled:opacity-45"
          >
            {pwSaving ? 'Saving...' : user.hasPassword ? 'Update Password' : 'Save Password'}
          </button>
        </form>
      </div>
    </div>
  );
};
