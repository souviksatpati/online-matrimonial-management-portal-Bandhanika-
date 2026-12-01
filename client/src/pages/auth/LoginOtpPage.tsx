import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { Alert } from '../../components/ui/Alert.js';
import { Smartphone, ArrowLeft, KeyRound } from 'lucide-react';

export const LoginOtpPage: React.FC = () => {
  const navigate = useNavigate();
  const { checkAuth } = useAuth();

  const [mobile, setMobile] = useState('+91');
  const [otp, setOtp] = useState('');
  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);

    try {
      setLoading(true);
      const res = await api.post('/auth/login-otp/request', { mobile });
      if (res.data.success) {
        setStep('verify');
        setInfoMsg('If registered, a 6-digit one-time login code has been sent to your mobile.');
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to request login code.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setLoading(true);
      const res = await api.post('/auth/login-otp/verify', { mobile, otp });
      if (res.data.success) {
        await checkAuth();
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Incorrect or expired login code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-rose-50 text-rose-600 rounded-full mb-3">
            <Smartphone className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bandhanika OTP Sign In</h1>
          <p className="text-sm text-slate-500 mt-1">
            Sign in securely with your verified mobile number
          </p>
        </div>

        {error && <div className="mb-4"><Alert type="error" message={error} /></div>}
        {infoMsg && <div className="mb-4"><Alert type="info" message={infoMsg} /></div>}

        {step === 'request' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div>
              <label htmlFor="mobile" className="block text-sm font-medium text-slate-700 mb-1">
                Registered Mobile Number
              </label>
              <input
                type="tel"
                id="mobile"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="+919876543210"
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm font-mono"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || mobile.length < 10}
              className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm text-sm disabled:opacity-50"
            >
              {loading ? 'Sending code...' : 'Send Login Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label htmlFor="otp" className="block text-sm font-medium text-slate-700 mb-1">
                Enter 6-Digit Code sent to {mobile}
              </label>
              <input
                type="text"
                id="otp"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                className="w-full text-center tracking-widest text-xl font-mono py-2.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-rose-500"
                maxLength={6}
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm text-sm disabled:opacity-50"
            >
              {loading ? 'Verifying...' : 'Sign In'}
            </button>

            <button
              type="button"
              onClick={() => setStep('request')}
              className="w-full text-xs text-slate-500 hover:text-slate-700 text-center block pt-2"
            >
              Change Mobile Number
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
          <Link to="/login" className="text-slate-500 hover:text-slate-700 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Use Password</span>
          </Link>
          <Link to="/register" className="font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1">
            <KeyRound className="w-3.5 h-3.5" />
            <span>Register New</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

