import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { api } from '../../services/api.js';
import { useAuth } from '../../context/AuthContext.js';
import { Alert } from '../../components/ui/Alert.js';

interface DevUserOption {
  id: string;
  fullName: string;
  email: string;
  gender: string | null;
  matrimonyId: string;
  isNew: boolean;
}

export const DevLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { checkAuth } = useAuth();

  const [loadingConfig, setLoadingConfig] = useState(true);
  const [devLoginEnabled, setDevLoginEnabled] = useState(false);
  const [devUsers, setDevUsers] = useState<DevUserOption[]>([]);
  const [selectedDevUser, setSelectedDevUser] = useState('blank_new_user');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [devLoading, setDevLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canProceed = termsAccepted && privacyAccepted;

  useEffect(() => {
    if (!import.meta.env.DEV) {
      setLoadingConfig(false);
      return;
    }

    let active = true;
    api
      .get('/auth/config')
      .then((res) => {
        if (!active) return;
        const enabled = Boolean(res.data?.data?.devLoginEnabled);
        setDevLoginEnabled(enabled);
        if (enabled) {
          return api.get('/auth/dev-users').then((uRes) => {
            if (!active) return;
            const list = (uRes.data?.data || []) as DevUserOption[];
            setDevUsers(list);
            if (list.length > 0 && list[0]) {
              setSelectedDevUser(list[0].id);
            }
          });
        }
        return undefined;
      })
      .catch(() => {
        if (active) setError('Could not load development sign-in configuration.');
      })
      .finally(() => {
        if (active) setLoadingConfig(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleDevLogin = async () => {
    if (!canProceed) {
      setError('Please tick both consent checkboxes before continuing.');
      return;
    }
    try {
      setError(null);
      setDevLoading(true);
      const res = await api.post('/auth/dev-login', {
        target: selectedDevUser,
        termsAccepted: true,
        privacyAccepted: true,
      });
      if (res.data?.success) {
        await checkAuth();
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Development sign-in failed.');
    } finally {
      setDevLoading(false);
    }
  };

  if (loadingConfig) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 text-center text-sm text-slate-600">
        Loading development sign-in...
      </div>
    );
  }

  if (!import.meta.env.DEV || !devLoginEnabled) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 text-center space-y-3">
          <h1 className="text-lg font-bold text-slate-900">Development Sign-In Unavailable</h1>
          <p className="text-sm text-slate-600">
            This page is only available in development when ENABLE_DEV_LOGIN=true.
          </p>
          <Link
            to="/login"
            className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-[#C81E3D] text-white text-sm font-semibold hover:bg-[#b01633] transition"
          >
            Go to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-md mx-auto py-8 sm:py-10 px-2 sm:px-6 space-y-4">
      {/* Big Banner */}
      <div className="bg-amber-400/95 text-amber-950 rounded-xl px-4 py-3.5 shadow-sm border border-amber-500 flex items-center gap-3">
        <AlertTriangle className="w-6 h-6 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-extrabold uppercase tracking-wide">
            Development testing only
          </p>
          <p className="text-xs font-medium text-amber-900">
            This hidden page is disabled in production builds.
          </p>
        </div>
      </div>

      <div className="bg-white p-5 sm:p-7 rounded-xl shadow-sm border border-slate-200 space-y-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Dev Account Sign-In</h1>
          <p className="text-sm sm:text-xs text-slate-500 mt-0.5">
            Choose a seeded demo profile or Blank New User to test onboarding.
          </p>
        </div>

        {error && <Alert type="error" message={error} />}

        <div className="space-y-3">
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

        <div className="flex flex-col gap-2.5 pt-1">
          <label
            htmlFor="dev-user-select"
            className="block text-xs font-semibold text-slate-700"
          >
            Select test account
          </label>
          <select
            id="dev-user-select"
            aria-label="Development sign-in user"
            value={selectedDevUser}
            onChange={(e) => setSelectedDevUser(e.target.value)}
            className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-amber-300 bg-white text-slate-800 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {devUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} {u.gender ? `(${u.gender})` : ''}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={!canProceed || devLoading}
            onClick={handleDevLogin}
            className="w-full min-h-[48px] py-2.5 px-4 bg-amber-700 hover:bg-amber-800 text-white text-sm font-semibold rounded-lg transition disabled:opacity-45 disabled:cursor-not-allowed"
          >
            {devLoading ? 'Signing in...' : 'Dev Sign In'}
          </button>
        </div>
      </div>
    </div>
  );
};
