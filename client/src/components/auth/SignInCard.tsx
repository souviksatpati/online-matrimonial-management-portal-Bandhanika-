import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert } from '../ui/Alert.js';
import { api } from '../../services/api.js';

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

  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoExpanded, setDemoExpanded] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);
  const [demoSharedPassword, setDemoSharedPassword] = useState('');
  const [demoEmail, setDemoEmail] = useState('');
  const [demoPassword, setDemoPassword] = useState('');
  const [demoLoading, setDemoLoading] = useState(false);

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
        if (!active) return;
        const enabled = Boolean(res.data?.data?.demoLoginEnabled);
        setDemoEnabled(enabled);
      })
      .catch(() => {
        if (active) setDemoEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleToggleDemo = async () => {
    const nextOpen = !demoExpanded;
    setDemoExpanded(nextOpen);
    setError(null);
    if (nextOpen && demoAccounts.length === 0) {
      try {
        const res = await api.get('/auth/demo-accounts');
        setDemoAccounts(res.data?.data?.accounts || []);
        setDemoSharedPassword(res.data?.data?.demoPassword || '');
      } catch {
        setDemoAccounts([]);
      }
    }
  };

  const handleGoogleContinue = () => {
    if (!canProceed) {
      setError('Please tick both consent checkboxes before continuing.');
      return;
    }
    setError(null);
    window.location.href = '/api/auth/google?termsAccepted=true&privacyAccepted=true';
  };

  const handleDemoSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProceed) {
      setError('Please tick both consent checkboxes before signing in.');
      return;
    }
    setError(null);
    setDemoLoading(true);
    try {
      await api.post('/auth/demo-login', {
        email: demoEmail,
        password: demoPassword,
        termsAccepted,
        privacyAccepted,
      });
      window.location.href = '/dashboard';
    } catch (err: any) {
      setError(
        err?.response?.data?.error?.message || 'Invalid demo email or password. Please try again.'
      );
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {error && <Alert type="error" message={error} />}

      <div className={compact ? 'space-y-2.5' : 'space-y-3'}>
        <label className="flex items-start gap-3 cursor-pointer text-left min-h-[44px] py-1.5 rounded-lg hover:bg-slate-50/70">
          <input
            type="checkbox"
            checked={termsAccepted}
            onChange={(e) => setTermsAccepted(e.target.checked)}
            className="mt-0.5 rounded text-rose-600 focus:ring-rose-500 h-5 w-5 shrink-0"
          />
          <span className="text-sm sm:text-xs text-slate-700 leading-snug">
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
          <span className="text-sm sm:text-xs text-slate-700 leading-snug">
            I acknowledge the{' '}
            <Link to="/privacy" className="font-semibold text-rose-700 underline hover:text-rose-800">
              Privacy Notice
            </Link>{' '}
            under the Digital Personal Data Protection Act, 2023. My contact details remain private by default.
          </span>
        </label>
      </div>

      {/* Official Google Sign-In Button */}
      <button
        type="button"
        disabled={!canProceed}
        onClick={handleGoogleContinue}
        className="w-full min-h-[48px] py-3 px-4 border border-[#747775] bg-white hover:bg-[#f8f9fa] text-[#1f1f1f] font-medium rounded-lg text-sm flex items-center justify-center gap-3 shadow-xs transition focus:outline-none focus:ring-2 focus:ring-rose-500 disabled:opacity-45 disabled:cursor-not-allowed"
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

      {demoEnabled && (
        <div className="pt-1 space-y-2.5">
          <div className="relative flex items-center justify-center">
            <span className="h-px bg-slate-200 flex-1" />
            <span className="px-2.5 text-xs text-slate-400">or</span>
            <span className="h-px bg-slate-200 flex-1" />
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={handleToggleDemo}
              className="text-xs font-semibold text-rose-700 hover:text-rose-800 underline"
            >
              Use demo credentials
            </button>
          </div>

          {demoExpanded && (
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-3 space-y-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-amber-900">
                  Demo accounts for testing only
                </p>
                {demoSharedPassword && (
                  <span className="text-[11px] font-mono bg-white px-1.5 py-0.5 rounded border border-amber-200 text-amber-900">
                    Pass: {demoSharedPassword}
                  </span>
                )}
              </div>

              {demoAccounts.length > 0 && (
                <div className="max-h-32 overflow-y-auto space-y-1 pr-1">
                  {demoAccounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="flex items-center justify-between gap-2 bg-white px-2 py-1 rounded border border-amber-100 text-[11px]"
                    >
                      <span className="truncate text-slate-700">
                        <strong className="font-semibold">{acc.fullName}</strong>{' '}
                        <span className="text-slate-400">({acc.email})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDemoEmail(acc.email);
                          setDemoPassword(demoSharedPassword);
                        }}
                        className="shrink-0 px-2 py-0.5 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold"
                      >
                        fill
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <form onSubmit={handleDemoSignIn} className="space-y-2">
                <input
                  type="email"
                  required
                  value={demoEmail}
                  onChange={(e) => setDemoEmail(e.target.value)}
                  placeholder="Demo email"
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <input
                  type="password"
                  required
                  value={demoPassword}
                  onChange={(e) => setDemoPassword(e.target.value)}
                  placeholder="Demo password"
                  className="w-full px-3 py-2 rounded-md border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
                <button
                  type="submit"
                  disabled={demoLoading || !canProceed}
                  className="w-full py-2 px-3 rounded-md bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold disabled:opacity-50"
                >
                  {demoLoading ? 'Signing in...' : 'Sign in'}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
