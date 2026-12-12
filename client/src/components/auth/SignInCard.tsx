import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { Alert } from '../ui/Alert.js';
import { api } from '../../services/api.js';
import { useAuth, RETURN_TO_STORAGE_KEY } from '../../context/AuthContext.js';

interface SignInCardProps {
  compact?: boolean;
}

interface DemoAccount {
  id: string;
  fullName: string;
  email: string;
  gender: string | null;
  matrimonyId: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  google_not_configured: 'Google Sign-In is not configured yet. Please add your Google keys to server/.env.',
  google_cancelled: 'Google Sign-In was cancelled.',
  google_invalid_request: 'Invalid Google Sign-In response. Please try again.',
  google_auth_failed: 'Could not verify your Google account. Please try again.',
  account_restricted: 'Your account is currently suspended, banned, or deactivated.',
  consent_required: 'Please tick both consent checkboxes before continuing with Google.',
};

export const SignInCard: React.FC<SignInCardProps> = ({ compact = false }) => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { checkAuth } = useAuth();

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const isWelcomeGoogle = searchParams.get('welcome') === 'google';
  const [welcomeSubmitting, setWelcomeSubmitting] = useState(false);

  // Manual Email & Password login/register
  const [emailExpanded, setEmailExpanded] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [fullName, setFullName] = useState('');
  const [manualEmail, setManualEmail] = useState('');
  const [manualPassword, setManualPassword] = useState('');
  const [showManualPassword, setShowManualPassword] = useState(false);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  // Demo credentials login
  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoExpanded, setDemoExpanded] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [demoSharedPassword, setDemoSharedPassword] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoPassword, setDemoPassword] = useState('');
  const [showDemoPassword, setShowDemoPassword] = useState(false);
  const [demoSubmitting, setDemoSubmitting] = useState(false);

  const canProceed = termsAccepted && privacyAccepted;

  useEffect(() => {
    const errKey = searchParams.get('error');
    if (errKey && ERROR_MESSAGES[errKey]) {
      setError(ERROR_MESSAGES[errKey]);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    api
      .get('/auth/config')
      .then((res) => {
        if (active && res.data?.data?.demoLoginEnabled) {
          setDemoEnabled(true);
        }
      })
      .catch(() => {
        // Ignore if auth config unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!demoEnabled || !demoExpanded) return;
    let active = true;
    api
      .get('/auth/demo-accounts')
      .then((res) => {
        if (!active) return;
        const data = res.data?.data;
        const accounts: DemoAccount[] = data?.accounts || [];
        const pw: string = data?.demoPassword || '';
        setDemoAccounts(accounts);
        setDemoSharedPassword(pw);
        // Auto-fill the first demo ID and password when opening Demo option
        if (!demoEmail && accounts.length > 0) {
          setDemoEmail(accounts[0]!.email);
        }
        if (!demoPassword && pw) {
          setDemoPassword(pw);
        }
      })
      .catch(() => {
        // Ignore
      });
    return () => {
      active = false;
    };
  }, [demoEnabled, demoExpanded, demoEmail, demoPassword]);

  const handleGoogleContinue = () => {
    setError(null);
    window.location.href = '/api/auth/google';
  };

  const getPostLoginTarget = () => {
    try {
      const saved = window.sessionStorage.getItem(RETURN_TO_STORAGE_KEY);
      if (saved && saved.startsWith('/') && !saved.startsWith('/login')) {
        window.sessionStorage.removeItem(RETURN_TO_STORAGE_KEY);
        return saved;
      }
    } catch {
      // Ignore
    }
    return '/dashboard';
  };

  const handleCompleteGoogleConsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProceed) {
      setError('Please tick both consent checkboxes to create your account.');
      return;
    }
    setError(null);
    setWelcomeSubmitting(true);
    try {
      await api.post('/auth/google/complete', {
        termsAccepted: true,
        privacyAccepted: true,
      });
      await checkAuth();
      navigate('/dashboard?setupPassword=1');
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          'Google verification expired. Please click Continue with Google again.'
      );
    } finally {
      setWelcomeSubmitting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegisterMode && !canProceed) {
      setError('Please tick both consent checkboxes before registering.');
      return;
    }
    if (!manualEmail.trim() || !manualPassword) {
      setError('Please enter both email and password.');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setManualSubmitting(true);
    try {
      if (isRegisterMode) {
        if (!fullName.trim() || fullName.trim().length < 2) {
          setError('Please enter your full name (at least 2 characters).');
          setManualSubmitting(false);
          return;
        }
        await api.post('/auth/email-register', {
          fullName: fullName.trim(),
          email: manualEmail.trim(),
          password: manualPassword,
          termsAccepted: true,
          privacyAccepted: true,
        });
        await checkAuth();
        navigate(getPostLoginTarget());
      } else {
        await api.post('/auth/login', {
          identifier: manualEmail.trim(),
          password: manualPassword,
        });
        await checkAuth();
        navigate(getPostLoginTarget());
      }
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          (isRegisterMode
            ? 'Could not create account. Please check your details.'
            : 'Invalid email or password. If you are a new user, click "New user? Register".')
      );
    } finally {
      setManualSubmitting(false);
    }
  };

  const handleDemoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!demoEmail.trim() || !demoPassword) {
      setError('Please enter both demo email and password.');
      return;
    }
    setError(null);
    setSuccessMsg(null);
    setDemoSubmitting(true);
    try {
      await api.post('/auth/demo-login', {
        email: demoEmail.trim(),
        password: demoPassword,
        termsAccepted: true,
        privacyAccepted: true,
      });
      await checkAuth();
      navigate(getPostLoginTarget());
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message ||
          'Invalid demo email or password. Please check and try again.'
      );
    } finally {
      setDemoSubmitting(false);
    }
  };

  if (isWelcomeGoogle) {
    return (
      <form onSubmit={handleCompleteGoogleConsent} className="space-y-4 text-left">
        {error && <Alert type="error" message={error} />}
        <div className="p-3.5 rounded-xl bg-rose-50/70 border border-rose-200">
          <p className="text-sm font-bold text-slate-900">Welcome to Bandhanika</p>
          <p className="text-xs text-slate-600 mt-1">
            Confirm these one-time terms and privacy acknowledgements to finish creating your account.
          </p>
        </div>
        <div className="space-y-2.5">
          <label className="flex items-start gap-3 cursor-pointer text-left min-h-[44px] py-1.5 rounded-lg hover:bg-slate-50/70">
            <input
              type="checkbox"
              checked={termsAccepted}
              onChange={(e) => setTermsAccepted(e.target.checked)}
              className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-5 w-5 shrink-0"
            />
            <span className="text-xs text-slate-700 leading-snug">
              I agree to the{' '}
              <Link to="/terms" className="font-semibold text-rose-700 underline hover:text-rose-800">
                Terms of Service
              </Link>{' '}
              and confirm I am 18 or older and will use this platform for matrimonial purposes only.
            </span>
          </label>
          <label className="flex items-start gap-3 cursor-pointer text-left min-h-[44px] py-1.5 rounded-lg hover:bg-slate-50/70">
            <input
              type="checkbox"
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-5 w-5 shrink-0"
            />
            <span className="text-xs text-slate-700 leading-snug">
              I acknowledge the{' '}
              <Link to="/privacy" className="font-semibold text-rose-700 underline hover:text-rose-800">
                Privacy Notice
              </Link>{' '}
              under the Digital Personal Data Protection Act, 2023. My contact details remain private by default.
            </span>
          </label>
        </div>
        <button
          type="submit"
          disabled={welcomeSubmitting || !canProceed}
          className="w-full min-h-[44px] py-2.5 px-4 rounded-lg bg-[#C81E3D] hover:bg-[#9F1239] text-white text-sm font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {welcomeSubmitting ? 'Creating account...' : 'Accept & Continue'}
        </button>
      </form>
    );
  }

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {error && <Alert type="error" message={error} />}
      {successMsg && <Alert type="success" message={successMsg} />}

      {/* Official Google Sign-In Button */}
      <button
        type="button"
        onClick={handleGoogleContinue}
        className="w-full min-h-[48px] py-3 px-4 border border-[#747775] bg-white hover:bg-[#f8f9fa] text-[#1f1f1f] font-medium rounded-lg text-sm flex items-center justify-center gap-3 shadow-xs transition focus:outline-none focus:ring-2 focus:ring-rose-500"
      >
        <svg className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
          />
        </svg>
        <span>Continue with Google</span>
      </button>

      <p className="text-[11px] text-center text-slate-500 leading-snug">
        By continuing you agree to our{' '}
        <Link to="/terms" className="font-semibold text-rose-700 underline hover:text-rose-800">
          Terms of Service
        </Link>{' '}
        and{' '}
        <Link to="/privacy" className="font-semibold text-rose-700 underline hover:text-rose-800">
          Privacy Notice
        </Link>
        .
      </p>

      {/* Divider + Manual Email/Password & Demo Credentials Links */}
      <div className="pt-1 space-y-2.5">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="h-px flex-1 bg-slate-200" />
          <span>or</span>
          <span className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => {
              setEmailExpanded((prev) => !prev);
              setDemoExpanded(false);
            }}
            className="text-xs font-semibold text-slate-700 hover:text-rose-700 underline underline-offset-2"
          >
            {emailExpanded ? 'Hide email login' : 'Sign in with email & password'}
          </button>

          {demoEnabled && (
            <button
              type="button"
              onClick={() => {
                setDemoExpanded((prev) => !prev);
                setEmailExpanded(false);
              }}
              className="text-xs font-semibold text-rose-700 hover:text-rose-800 underline underline-offset-2"
            >
              {demoExpanded ? 'Hide demo credentials' : 'Use demo credentials'}
            </button>
          )}
        </div>

        {/* Manual Email & Password Form */}
        {emailExpanded && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-left">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-800">
                {isRegisterMode ? 'Register with Email' : 'Member Email Sign-In'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsRegisterMode((prev) => !prev);
                  setError(null);
                  setSuccessMsg(null);
                }}
                className="text-[11px] font-semibold text-rose-700 hover:text-rose-800 underline"
              >
                {isRegisterMode ? 'Already registered? Sign in' : 'New user? Register'}
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-2.5">
              {isRegisterMode && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={manualEmail}
                  onChange={(e) => setManualEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showManualPassword ? 'text' : 'password'}
                    required
                    value={manualPassword}
                    onChange={(e) => setManualPassword(e.target.value)}
                    placeholder={isRegisterMode ? 'At least 8 characters' : 'Enter your password'}
                    className="w-full px-3 py-2 pr-10 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowManualPassword((prev) => !prev)}
                    aria-label={showManualPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                  >
                    {showManualPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              {isRegisterMode && (
                <div className="space-y-1.5 pt-1">
                  <label className="flex items-start gap-2.5 cursor-pointer text-left">
                    <input
                      type="checkbox"
                      checked={termsAccepted}
                      onChange={(e) => setTermsAccepted(e.target.checked)}
                      className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-4 w-4 shrink-0"
                    />
                    <span className="text-[11px] text-slate-700">
                      I agree to the{' '}
                      <Link to="/terms" className="font-semibold text-rose-700 underline">
                        Terms of Service
                      </Link>{' '}
                      (18+, matrimonial use only).
                    </span>
                  </label>
                  <label className="flex items-start gap-2.5 cursor-pointer text-left">
                    <input
                      type="checkbox"
                      checked={privacyAccepted}
                      onChange={(e) => setPrivacyAccepted(e.target.checked)}
                      className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-4 w-4 shrink-0"
                    />
                    <span className="text-[11px] text-slate-700">
                      I acknowledge the{' '}
                      <Link to="/privacy" className="font-semibold text-rose-700 underline">
                        Privacy Notice
                      </Link>{' '}
                      (DPDP Act 2023).
                    </span>
                  </label>
                </div>
              )}
              <button
                type="submit"
                disabled={manualSubmitting || (isRegisterMode && !canProceed)}
                className="w-full min-h-[42px] py-2 px-4 rounded-lg bg-[#C81E3D] hover:bg-[#9F1239] text-white text-sm font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {manualSubmitting
                  ? isRegisterMode
                    ? 'Creating account...'
                    : 'Signing in...'
                  : isRegisterMode
                    ? 'Create account & Sign in'
                    : 'Sign in'}
              </button>
            </form>
          </div>
        )}

        {/* Demo Credentials Panel */}
        {demoEnabled && demoExpanded && (
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-left">
            <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              Demo accounts for testing only (ID &amp; password pre-filled)
            </p>

            <form onSubmit={handleDemoSubmit} className="space-y-2.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Demo Email</label>
                <input
                  type="email"
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  placeholder="demo.new@bandhanika.example"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Demo Password</label>
                <div className="relative">
                  <input
                    type={showDemoPassword ? 'text' : 'password'}
                    value={demoPassword}
                    onChange={(e) => setDemoPassword(e.target.value)}
                    placeholder="Enter demo password"
                    className="w-full px-3 py-2 pr-10 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowDemoPassword((prev) => !prev)}
                    aria-label={showDemoPassword ? 'Hide demo password' : 'Show demo password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                  >
                    {showDemoPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={demoSubmitting}
                className="w-full min-h-[42px] py-2 px-4 rounded-lg bg-[#C81E3D] hover:bg-[#9F1239] text-white text-sm font-semibold transition disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {demoSubmitting ? 'Signing in...' : 'Login with Demo Account'}
              </button>
            </form>

            {demoAccounts.length > 0 && (
              <div className="pt-2 border-t border-slate-200 space-y-1.5">
                {demoSharedPassword && (
                  <p className="text-[11px] text-slate-600">
                    Shared demo password:{' '}
                    <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 font-mono text-slate-900">
                      {demoSharedPassword}
                    </code>
                  </p>
                )}
                <div className="max-h-36 overflow-y-auto space-y-1 pr-1">
                  {demoAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-2 text-xs bg-white border border-slate-200 rounded-lg px-2.5 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-800 truncate">{acc.fullName}</p>
                        <p className="text-[11px] text-slate-500 truncate">{acc.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDemoEmail(acc.email);
                          if (demoSharedPassword) setDemoPassword(demoSharedPassword);
                        }}
                        className="px-2.5 py-1 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-[11px] shrink-0"
                      >
                        fill
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
