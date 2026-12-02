import React, { useState } from 'react';
import { ShieldCheck, Smartphone, CheckCircle2 } from 'lucide-react';
import { ProfileDraft } from '../types.js';
import { api } from '../../../services/api.js';
import { useAuth } from '../../../context/AuthContext.js';

interface Props {
  draft: ProfileDraft;
  updateField?: <K extends keyof ProfileDraft>(field: K, value: ProfileDraft[K]) => void;
}

export const LockedRegistrationFields: React.FC<Props> = ({ draft, updateField }) => {
  const { user, checkAuth } = useAuth();
  const [mobileInput, setMobileInput] = useState(draft.mobile || user?.mobile || '+91');
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [otpLoading, setOtpLoading] = useState(false);
  const [otpMessage, setOtpMessage] = useState<string | null>(null);
  const [otpError, setOtpError] = useState<string | null>(null);

  const isMobileVerified = Boolean(user?.mobileVerified);

  const handleRequestOtp = async () => {
    setOtpError(null);
    setOtpMessage(null);
    try {
      setOtpLoading(true);
      const res = await api.post('/profile/mobile-otp/request', { mobile: mobileInput.trim() });
      setOtpSent(true);
      setDevOtp(res.data?.data?.devOtp || null);
      setOtpMessage(res.data?.data?.message || 'OTP sent.');
    } catch (err: any) {
      setOtpError(err.response?.data?.error?.message || 'Could not send mobile OTP.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpError(null);
    setOtpMessage(null);
    try {
      setOtpLoading(true);
      const res = await api.post('/profile/mobile-otp/verify', { otp: otpInput.trim() });
      if (res.data?.success) {
        updateField?.('mobile', res.data.data.mobile);
        setOtpSent(false);
        setDevOtp(null);
        setOtpInput('');
        setOtpMessage('Mobile number verified!');
        await checkAuth();
      }
    } catch (err: any) {
      setOtpError(err.response?.data?.error?.message || 'Invalid OTP code.');
    } finally {
      setOtpLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200/80 pb-2.5">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Identity &amp; Contact Verification</h4>
          <p className="text-xs text-slate-600">
            Email is verified via Google. Verify your mobile number for Level-1 Contact Verified status.
          </p>
        </div>
        <span className="text-xs font-mono font-semibold text-slate-800 flex items-center gap-1 shrink-0">
          {draft.matrimonyId || user?.matrimonyId || '—'}
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Profile Created For *
          </label>
          <select
            value={draft.profileFor || 'self'}
            onChange={(e) => updateField?.('profileFor', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <option value="self">Myself</option>
            <option value="parent">Son / Daughter (Parent)</option>
            <option value="sibling">Brother / Sister</option>
            <option value="relative">Relative / Friend</option>
            <option value="guardian">Legal Guardian</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Gender *</label>
          <select
            value={draft.gender || ''}
            onChange={(e) => updateField?.('gender', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Date of Birth (18+) *
          </label>
          <input
            type="date"
            value={draft.dateOfBirth || ''}
            onChange={(e) => updateField?.('dateOfBirth', e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
        </div>
      </div>

      {/* Mobile Number + OTP Verification */}
      <div className="pt-2 border-t border-slate-200/70 space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-slate-600" />
            <span>Mobile Number (Private by default)</span>
          </label>
          {isMobileVerified ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
              <CheckCircle2 className="w-3 h-3" /> Mobile Verified
            </span>
          ) : (
            <span className="text-[11px] font-medium text-amber-800 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
              Unverified
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="tel"
            value={mobileInput}
            onChange={(e) => setMobileInput(e.target.value)}
            placeholder="+919876543210"
            className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
          />
          <button
            type="button"
            disabled={otpLoading || !mobileInput.trim()}
            onClick={handleRequestOtp}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50 shrink-0"
          >
            {otpLoading ? 'Sending...' : isMobileVerified ? 'Change & Verify' : 'Send OTP'}
          </button>
        </div>

        {otpSent && (
          <div className="flex flex-col sm:flex-row gap-2 pt-1">
            <input
              type="text"
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="Enter 6-digit OTP"
              maxLength={6}
              className="flex-1 px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-900 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <button
              type="button"
              disabled={otpLoading || otpInput.trim().length !== 6}
              onClick={handleVerifyOtp}
              className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg transition disabled:opacity-50 shrink-0"
            >
              Verify OTP
            </button>
          </div>
        )}

        {devOtp && (
          <p className="text-xs font-mono text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
            Dev-only OTP code: <strong>{devOtp}</strong>
          </p>
        )}
        {otpMessage && <p className="text-xs text-emerald-700 font-medium">{otpMessage}</p>}
        {otpError && <p className="text-xs text-rose-700 font-medium">{otpError}</p>}
      </div>
    </div>
  );
};
