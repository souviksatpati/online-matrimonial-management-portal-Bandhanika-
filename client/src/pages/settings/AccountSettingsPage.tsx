import React, { useEffect, useState } from 'react';
import { settingsService } from '../../services/settingsService.js';

export const AccountSettingsPage: React.FC = () => {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Password change state
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passSubmitting, setPassSubmitting] = useState(false);

  // TOTP 2FA state
  const [totpData, setTotpData] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [totpCode, setTotpCode] = useState('');
  const [totpSubmitting, setTotpSubmitting] = useState(false);

  // Deletion state
  const [delPassword, setDelPassword] = useState('');
  const [delReason, setDelReason] = useState('');
  const [delModalOpen, setDelModalOpen] = useState(false);

  // Found Match state
  const [matchOutcome, setMatchOutcome] = useState<'engaged' | 'married'>('engaged');
  const [storyConsent, setStoryConsent] = useState(false);
  const [storyText, setStoryText] = useState('');
  const [matchModalOpen, setMatchModalOpen] = useState(false);

  useEffect(() => {
    settingsService
      .getSessions()
      .then((res: { success: boolean; data: any[] }) => setSessions(res.data || []))
      .catch((err: Error) => setMessage({ type: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass !== confirmPass) {
      setMessage({ type: 'error', text: 'New passwords do not match' });
      return;
    }
    setPassSubmitting(true);
    setMessage(null);
    try {
      const res = await settingsService.changePassword(currentPass, newPass);
      setMessage({ type: 'success', text: res.message });
      setCurrentPass('');
      setNewPass('');
      setConfirmPass('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setPassSubmitting(false);
    }
  };

  const handleStartTotp = async () => {
    try {
      const res = await settingsService.setupTotp();
      setTotpData(res);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleVerifyTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpData || !totpCode) return;
    setTotpSubmitting(true);
    try {
      const res = await settingsService.enableTotp(totpData.secret, totpCode);
      setMessage({ type: 'success', text: res.message });
      setTotpData(null);
      setTotpCode('');
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setTotpSubmitting(false);
    }
  };

  const handlePause = async () => {
    if (!window.confirm('Pause your profile? Your profile will be hidden and you will receive no new interests.')) return;
    try {
      const res = await settingsService.pauseProfile();
      setMessage({ type: 'success', text: res.message });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleReactivate = async () => {
    try {
      const res = await settingsService.reactivateProfile();
      setMessage({ type: 'success', text: res.message });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleExportData = async () => {
    try {
      const data = await settingsService.exportPersonalData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bandhanika-personal-data-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage({ type: 'success', text: 'Personal data archive downloaded successfully (DPDP Act 2023).' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleDeleteRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await settingsService.requestDeletion(delPassword, delReason);
      setDelModalOpen(false);
      setMessage({ type: 'success', text: res.message });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleCancelDeletion = async () => {
    try {
      const res = await settingsService.cancelDeletion();
      setMessage({ type: 'success', text: res.message });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleFoundMatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await settingsService.markFoundMatch(matchOutcome, storyConsent, storyText);
      setMatchModalOpen(false);
      setMessage({ type: 'success', text: res.message });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-6">
        <div className="text-gray-500 font-medium">Loading account settings...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div>
          <h1 className="text-3xl font-serif font-bold text-gray-900">Account & Security</h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage your credentials, two-factor authentication, active devices, and profile lifecycle.
          </p>
        </div>

        {message && (
          <div
            className={`p-4 rounded-xl text-sm ${
              message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Change Password Form */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-6">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Change Password</h2>
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-lg">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
              <input
                type="password"
                required
                value={currentPass}
                onChange={(e) => setCurrentPass(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">New Password (Min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
              <input
                type="password"
                required
                value={confirmPass}
                onChange={(e) => setConfirmPass(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-rose-500 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={passSubmitting}
              className="px-5 py-2.5 bg-neutral-900 hover:bg-neutral-800 text-white rounded-lg text-sm font-medium transition disabled:opacity-50"
            >
              {passSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>

        {/* Two-Factor Authentication (TOTP) */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Two-Factor Authentication (TOTP)</h2>
          <p className="text-sm text-gray-600">
            Secure your matrimonial account with an authenticator app (such as Google Authenticator or Microsoft Authenticator).
          </p>

          {!totpData ? (
            <button
              onClick={handleStartTotp}
              className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-gray-800 font-medium text-sm rounded-lg transition"
            >
              Configure Two-Factor App
            </button>
          ) : (
            <form onSubmit={handleVerifyTotp} className="p-4 bg-neutral-50 rounded-xl space-y-3 max-w-md">
              <div className="text-xs font-semibold uppercase text-gray-500">Authenticator Secret Key</div>
              <div className="font-mono text-sm bg-white p-2 border rounded select-all">{totpData.secret}</div>
              <p className="text-xs text-gray-500">Enter this secret into your authenticator app, then type the 6-digit code below:</p>
              <input
                type="text"
                placeholder="6-digit code"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                className="w-full px-3 py-2 border rounded text-center tracking-widest font-mono text-lg"
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={totpSubmitting || totpCode.length < 6}
                  className="px-4 py-2 bg-emerald-600 text-white text-sm font-medium rounded-lg hover:bg-emerald-700 transition"
                >
                  {totpSubmitting ? 'Verifying...' : 'Enable 2FA'}
                </button>
                <button
                  type="button"
                  onClick={() => setTotpData(null)}
                  className="px-4 py-2 border text-gray-700 text-sm rounded-lg hover:bg-neutral-100"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Active Devices & Sessions */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-neutral-200 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 border-b pb-3">Active Sessions & Devices</h2>
          <div className="divide-y divide-gray-100">
            {sessions.map((sess: any) => (
              <div key={sess.id} className="py-3 flex items-center justify-between text-sm">
                <div>
                  <div className="font-medium text-gray-800">
                    {sess.deviceInfo?.browser || 'Browser'} on {sess.deviceInfo?.os || 'Device'}
                  </div>
                  <div className="text-xs text-gray-400">
                    Last active: {new Date(sess.lastActiveAt).toLocaleString()}
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 bg-emerald-50 text-emerald-700 font-medium rounded-full">
                  Active
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* I Found My Match */}
        <div className="bg-gradient-to-r from-rose-50 via-amber-50 to-pink-50 p-6 sm:p-8 rounded-2xl shadow-sm border border-rose-200 space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">💍</span>
            <div>
              <h2 className="text-lg font-serif font-bold text-gray-900">Found Your Match on Bandhanika?</h2>
              <p className="text-xs text-gray-600">
                Celebrate your journey! We will hide your profile from search and close all pending interest requests neutrally.
              </p>
            </div>
          </div>
          <button
            onClick={() => setMatchModalOpen(true)}
            className="px-5 py-2.5 bg-[#C81E3D] hover:bg-[#b01a35] text-white text-sm font-semibold rounded-xl shadow-sm transition"
          >
            Mark as Engaged / Married
          </button>
        </div>

        {/* Lifecycle & Danger Zone */}
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-rose-200 space-y-6">
          <h2 className="text-lg font-semibold text-rose-800 border-b border-rose-100 pb-3">Profile Lifecycle & Data Privacy</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 border rounded-xl space-y-2">
              <h3 className="font-medium text-sm text-gray-900">Pause Profile</h3>
              <p className="text-xs text-gray-500">Temporarily hide your profile from search. Restore anytime.</p>
              <div className="flex gap-2">
                <button onClick={handlePause} className="px-3 py-1.5 border border-gray-300 rounded text-xs font-medium hover:bg-neutral-50">
                  Pause
                </button>
                <button onClick={handleReactivate} className="px-3 py-1.5 bg-neutral-900 text-white rounded text-xs font-medium hover:bg-neutral-800">
                  Reactivate
                </button>
              </div>
            </div>

            <div className="p-4 border rounded-xl space-y-2">
              <h3 className="font-medium text-sm text-gray-900">Export Personal Data</h3>
              <p className="text-xs text-gray-500">Download a complete JSON copy of your profile under DPDP Act principles.</p>
              <button onClick={handleExportData} className="px-3 py-1.5 border border-gray-300 rounded text-xs font-medium hover:bg-neutral-50">
                Download Data Archive
              </button>
            </div>

            <div className="p-4 border border-rose-200 rounded-xl space-y-2 sm:col-span-2">
              <h3 className="font-medium text-sm text-rose-800">Account Deletion (30-Day Grace Period)</h3>
              <p className="text-xs text-gray-600">
                Request permanent account deletion. Your profile is hidden immediately, followed by a 30-day grace period during which you can cancel deletion before permanent purge.
              </p>
              <div className="flex gap-3 pt-1">
                <button
                  onClick={() => setDelModalOpen(true)}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-semibold transition"
                >
                  Request Account Deletion
                </button>
                <button
                  onClick={handleCancelDeletion}
                  className="px-4 py-1.5 border border-gray-300 rounded text-xs font-medium hover:bg-neutral-50"
                >
                  Cancel Pending Deletion
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Found Match Dialog */}
      {matchModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleFoundMatch} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-serif font-bold text-gray-900">Congratulations! 💐</h3>
            <p className="text-xs text-gray-600">
              We are delighted for you. Select your outcome to update your profile:
            </p>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
              <select
                value={matchOutcome}
                onChange={(e) => setMatchOutcome(e.target.value as any)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              >
                <option value="engaged">Engaged</option>
                <option value="married">Happily Married</option>
              </select>
            </div>
            <label className="flex items-start gap-2 pt-2">
              <input
                type="checkbox"
                checked={storyConsent}
                onChange={(e) => setStoryConsent(e.target.checked)}
                className="mt-1 w-4 h-4 text-rose-600 rounded"
              />
              <span className="text-xs text-gray-700">
                I give explicit consent to share our success story on Bandhanika (optional, withdrawable at any time per D11).
              </span>
            </label>
            {storyConsent && (
              <div>
                <textarea
                  placeholder="Share a short note about how you met on Bandhanika..."
                  value={storyText}
                  onChange={(e) => setStoryText(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border rounded-lg text-xs"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMatchModalOpen(false)}
                className="px-4 py-2 border text-gray-700 text-sm rounded-lg hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-[#C81E3D] text-white text-sm font-semibold rounded-lg">
                Confirm & Hide Profile
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Deletion Dialog */}
      {delModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleDeleteRequest} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold text-rose-800">Confirm Account Deletion</h3>
            <p className="text-xs text-gray-600">
              Please enter your password to confirm. Your profile will be removed from view immediately, and a 30-day grace period will start before permanent deletion.
            </p>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Your Password</label>
              <input
                type="password"
                required
                value={delPassword}
                onChange={(e) => setDelPassword(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Optional Reason</label>
              <input
                type="text"
                placeholder="Reason for leaving..."
                value={delReason}
                onChange={(e) => setDelReason(e.target.value)}
                className="w-full px-3 py-2 border rounded-lg text-sm"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDelModalOpen(false)}
                className="px-4 py-2 border text-gray-700 text-sm rounded-lg hover:bg-neutral-50"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 bg-rose-600 text-white text-sm font-semibold rounded-lg hover:bg-rose-700">
                Confirm Deletion Request
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
