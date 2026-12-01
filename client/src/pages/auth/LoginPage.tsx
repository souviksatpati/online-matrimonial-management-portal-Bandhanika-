import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { Alert } from '../../components/ui/Alert.js';
import { GoogleSignInButton } from '../../components/auth/GoogleSignInButton.js';
import { LogIn, Smartphone, KeyRound, Eye, EyeOff } from 'lucide-react';

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google Sign-In is not configured on this server.',
  google_cancelled: 'Google Sign-In was cancelled.',
  google_invalid_request: 'Invalid Google Sign-In response. Please try again.',
  google_auth_failed: 'Could not verify your Google account. Please try again.',
  account_restricted: 'Your account is currently suspended, banned, or deactivated.',
};

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { checkAuth } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const errKey = searchParams.get('error');
    if (errKey && GOOGLE_ERROR_MESSAGES[errKey]) {
      setError(GOOGLE_ERROR_MESSAGES[errKey]);
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setLoading(true);
      const res = await api.post('/auth/login', { identifier, password });
      if (res.data.success) {
        await checkAuth();
        navigate('/dashboard');
      }
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error?.message ||
        'Failed to sign in. Please check your credentials.';
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-12 px-4 sm:px-6">
      <div className="bg-white p-6 sm:p-8 rounded-xl shadow-sm border border-slate-200">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-rose-50 text-rose-600 rounded-full mb-3">
            <LogIn className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bandhanika Sign In</h1>
          <p className="text-sm text-slate-500 mt-1">
            Access your verified matrimonial profile
          </p>
        </div>

        {error && <div className="mb-5"><Alert type="error" message={error} /></div>}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="identifier" className="block text-sm font-medium text-slate-700 mb-1">
              Email or Mobile Number
            </label>
            <input
              type="text"
              id="identifier"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="name@example.com or +919876543210"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-xs text-rose-600 hover:text-rose-700 font-medium"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500 transition disabled:opacity-50 text-sm flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <span>Signing in...</span>
            ) : (
              <>
                <KeyRound className="w-4 h-4" />
                <span>Sign In with Password</span>
              </>
            )}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-white px-2 text-slate-400">or</span>
          </div>
        </div>

        <div className="space-y-3">
          <GoogleSignInButton label="Continue with Google" />

          {/* Alternative: Mobile OTP Login */}
          <Link
            to="/login-otp"
            className="w-full py-2.5 px-4 border border-slate-300 hover:bg-slate-50 text-slate-700 font-medium rounded-lg text-sm flex items-center justify-center gap-2 transition"
          >
            <Smartphone className="w-4 h-4 text-slate-500" />
            <span>Sign In with Mobile OTP</span>
          </Link>
        </div>

        <p className="text-center text-sm text-slate-500 mt-6 pt-4 border-t border-slate-100">
          New applicant?{' '}
          <Link to="/register" className="font-semibold text-rose-600 hover:text-rose-700">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

