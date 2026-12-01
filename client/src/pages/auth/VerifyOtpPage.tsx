import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { api } from '../../services/api.js';
import { Alert } from '../../components/ui/Alert.js';
import { Mail, Phone, ShieldCheck, CheckCircle2 } from 'lucide-react';

export const VerifyOtpPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const state = (location.state as { userId?: string; email?: string; mobile?: string; devEmailOtp?: string; devMobileOtp?: string }) || {};
  const [userId, setUserId] = useState<string>(state.userId || '');
  const email = state.email || '';
  const mobile = state.mobile || '';
  const devEmailOtp = state.devEmailOtp || '';
  const devMobileOtp = state.devMobileOtp || '';

  const [activeTab, setActiveTab] = useState<'email' | 'mobile'>('email');
  const [emailOtp, setEmailOtp] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');

  const [emailVerified, setEmailVerified] = useState(false);
  const [mobileVerified, setMobileVerified] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Resend cooldown timer
  const [cooldown, setCooldown] = useState(60);

  useEffect(() => {
    if (cooldown > 0) {
      const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [cooldown]);

  const handleVerifyEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    try {
      setLoading(true);
      const res = await api.post('/auth/verify-email', { userId, otp: emailOtp });
      if (res.data.success) {
        setEmailVerified(true);
        setSuccessMsg('Email address verified successfully!');
        if (!mobileVerified) {
          setActiveTab('mobile');
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to verify email code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyMobile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    try {
      setLoading(true);
      const res = await api.post('/auth/verify-mobile', { userId, otp: mobileOtp });
      if (res.data.success) {
        setMobileVerified(true);
        setSuccessMsg('Mobile number verified successfully!');
        if (!emailVerified) {
          setActiveTab('email');
        }
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to verify mobile code.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async (channel: 'email' | 'sms') => {
    if (cooldown > 0) return;
    setError(null);
    try {
      const res = await api.post('/auth/resend-otp', { userId, channel });
      if (res.data.success) {
        setSuccessMsg(`A new code was sent to your ${channel === 'email' ? 'email' : 'mobile'}.`);
        setCooldown(60);
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Could not resend code. Please try again.');
    }
  };

  const bothVerified = emailVerified && mobileVerified;

  return (
    <div className="max-w-md mx-auto py-10 px-4 sm:px-6">
      <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-rose-50 text-rose-600 rounded-full mb-3">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Verify Contact Details</h1>
          <p className="text-sm text-slate-500 mt-1">
            Bandhanika Tiered Verification: Both email and mobile must be verified to earn Level 1 Contact Verification.
          </p>
        </div>

        {error && <div className="mb-4"><Alert type="error" message={error} /></div>}
        {successMsg && <div className="mb-4"><Alert type="success" message={successMsg} /></div>}

        {/* Development mode: show OTPs in browser */}
        {(devEmailOtp || devMobileOtp) && (
          <div className="mb-5 p-4 rounded-lg border-2 border-dashed border-amber-400 bg-amber-50">
            <p className="text-xs font-bold text-amber-800 uppercase tracking-wide mb-2">⚠ Development Mode — Your OTP Codes</p>
            {devEmailOtp && (
              <p className="text-sm text-amber-900">
                <span className="font-semibold">Email OTP:</span>{' '}
                <span className="font-mono font-bold text-lg tracking-widest">{devEmailOtp}</span>
              </p>
            )}
            {devMobileOtp && (
              <p className="text-sm text-amber-900 mt-1">
                <span className="font-semibold">Mobile OTP:</span>{' '}
                <span className="font-mono font-bold text-lg tracking-widest">{devMobileOtp}</span>
              </p>
            )}
            <p className="text-xs text-amber-700 mt-2">These codes are only shown in development mode and are never shown in production.</p>
          </div>
        )}

        {!userId && (
          <div className="mb-4">
            <label htmlFor="manualUserId" className="block text-xs font-semibold text-slate-600 uppercase mb-1">
              User ID
            </label>
            <input
              type="text"
              id="manualUserId"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="Paste your User ID from registration"
              className="w-full px-3 py-2 text-sm border rounded-lg"
            />
          </div>
        )}

        {/* Verification Status Overview */}
        <div className="flex gap-2 p-3 bg-slate-50 rounded-lg mb-6 text-xs border border-slate-200">
          <div className={`flex-1 flex items-center gap-1.5 p-2 rounded ${emailVerified ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-slate-600'}`}>
            {emailVerified ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Mail className="w-4 h-4" />}
            <span>Email: {emailVerified ? 'Verified' : 'Pending'}</span>
          </div>
          <div className={`flex-1 flex items-center gap-1.5 p-2 rounded ${mobileVerified ? 'bg-emerald-50 text-emerald-700 font-semibold' : 'text-slate-600'}`}>
            {mobileVerified ? <CheckCircle2 className="w-4 h-4 text-emerald-600" /> : <Phone className="w-4 h-4" />}
            <span>Mobile: {mobileVerified ? 'Verified' : 'Pending'}</span>
          </div>
        </div>

        {bothVerified ? (
          <div className="text-center py-4 space-y-4">
            <div className="inline-flex p-3 bg-emerald-100 text-emerald-700 rounded-full">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-lg font-bold text-slate-900">Contact Verified (Level 1)</h2>
            <p className="text-sm text-slate-600">
              Both your email and mobile numbers have been verified. You can now sign in to your applicant dashboard.
            </p>
            <button
              onClick={() => navigate('/login')}
              className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm text-sm"
            >
              Proceed to Sign In
            </button>
          </div>
        ) : (
          <div>
            {/* Tabs */}
            <div className="flex border-b border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => setActiveTab('email')}
                className={`flex-1 pb-2.5 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition ${
                  activeTab === 'email'
                    ? 'border-rose-600 text-rose-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Mail className="w-4 h-4" />
                <span>Verify Email</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mobile')}
                className={`flex-1 pb-2.5 text-sm font-semibold flex items-center justify-center gap-2 border-b-2 transition ${
                  activeTab === 'mobile'
                    ? 'border-rose-600 text-rose-600'
                    : 'border-transparent text-slate-500 hover:text-slate-700'
                }`}
              >
                <Phone className="w-4 h-4" />
                <span>Verify Mobile</span>
              </button>
            </div>

            {activeTab === 'email' ? (
              <form onSubmit={handleVerifyEmail} className="space-y-4">
                <div>
                  <label htmlFor="emailOtp" className="block text-sm font-medium text-slate-700 mb-1">
                    Enter 6-Digit Email Code {email && <span className="text-slate-500">for {email}</span>}
                  </label>
                  <input
                    type="text"
                    id="emailOtp"
                    value={emailOtp}
                    onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full text-center tracking-widest text-xl font-mono py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                    maxLength={6}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || emailOtp.length !== 6 || emailVerified}
                  className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm text-sm disabled:opacity-50"
                >
                  {emailVerified ? 'Email Already Verified' : loading ? 'Verifying...' : 'Confirm Email Code'}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => handleResend('email')}
                    disabled={cooldown > 0}
                    className="text-xs text-rose-600 hover:underline disabled:text-slate-400"
                  >
                    {cooldown > 0 ? `Resend email code in ${cooldown}s` : 'Resend Email Code'}
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleVerifyMobile} className="space-y-4">
                <div>
                  <label htmlFor="mobileOtp" className="block text-sm font-medium text-slate-700 mb-1">
                    Enter 6-Digit Mobile Code {mobile && <span className="text-slate-500">for {mobile}</span>}
                  </label>
                  <input
                    type="text"
                    id="mobileOtp"
                    value={mobileOtp}
                    onChange={(e) => setMobileOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    className="w-full text-center tracking-widest text-xl font-mono py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                    maxLength={6}
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || mobileOtp.length !== 6 || mobileVerified}
                  className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm text-sm disabled:opacity-50"
                >
                  {mobileVerified ? 'Mobile Already Verified' : loading ? 'Verifying...' : 'Confirm Mobile Code'}
                </button>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={() => handleResend('sms')}
                    disabled={cooldown > 0}
                    className="text-xs text-rose-600 hover:underline disabled:text-slate-400"
                  >
                    {cooldown > 0 ? `Resend mobile code in ${cooldown}s` : 'Resend Mobile Code'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-100 text-center">
          <Link to="/login" className="text-xs text-slate-500 hover:text-slate-700">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

