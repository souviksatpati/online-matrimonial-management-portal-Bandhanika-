import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { adminService } from '../../services/adminService.js';
import { api } from '../../services/api.js';

const ADMIN_OAUTH_ERRORS: Record<string, string> = {
  not_an_admin: 'Not an admin account',
  google_not_configured: 'Google Sign-In is not configured on this server.',
  google_cancelled: 'Google Sign-In was cancelled.',
  google_invalid_request: 'Invalid Google Sign-In response. Please try again.',
  google_auth_failed: 'Could not verify your Google account.',
};

export const AdminLoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState('admin@bandhanika.com');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [showTotpField, setShowTotpField] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [demoEnabled, setDemoEnabled] = useState(false);
  const [demoExpanded, setDemoExpanded] = useState(false);
  const [demoAdminEmail, setDemoAdminEmail] = useState('');
  const [demoAdminPassword, setDemoAdminPassword] = useState('');
  const [demoEmailInput, setDemoEmailInput] = useState('');
  const [demoPasswordInput, setDemoPasswordInput] = useState('');

  const navigate = useNavigate();

  useEffect(() => {
    const errKey = searchParams.get('error');
    if (errKey && ADMIN_OAUTH_ERRORS[errKey]) {
      setError(ADMIN_OAUTH_ERRORS[errKey]);
    }
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    api
      .get('/admin/auth/config')
      .then((res) => {
        if (!active) return;
        const data = res.data?.data;
        if (data?.demoLoginEnabled) {
          setDemoEnabled(true);
          setDemoAdminEmail(data.demoAdminEmail || 'demo.admin@bandhanika.com');
          setDemoAdminPassword(data.demoAdminPassword || '');
        }
      })
      .catch(() => {
        if (active) setDemoEnabled(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await adminService.login(email, password, totpCode || undefined);
      navigate('/admin/dashboard');
    } catch (err: any) {
      const msg = err.message || 'Login failed';
      if (msg.toLowerCase().includes('totp') || msg.toLowerCase().includes('2fa')) {
        setShowTotpField(true);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/admin/auth/demo-login', {
        email: demoEmailInput,
        password: demoPasswordInput,
      });
      navigate('/admin/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.error?.message || 'Invalid demo admin credentials');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center space-x-2 mb-2">
            <span className="text-2xl font-bold bg-gradient-to-r from-rose-400 to-amber-400 bg-clip-text text-transparent">
              Bandhanika
            </span>
            <span className="text-xs bg-rose-950 text-rose-300 px-2 py-0.5 rounded border border-rose-800 font-bold uppercase">
              Admin
            </span>
          </div>
          <h2 className="text-xl font-bold text-white">Administration Portal</h2>
          <p className="text-xs text-slate-400 mt-1">Authorized staff only. All actions are audited.</p>
        </div>

        {error && (
          <div className="mb-6 p-3 rounded-lg bg-rose-950/80 border border-rose-800/80 text-rose-200 text-sm">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            window.location.href = '/api/admin/auth/google';
          }}
          className="w-full mb-4 py-2.5 px-4 rounded-lg bg-white hover:bg-slate-100 text-slate-900 font-medium text-sm flex items-center justify-center gap-2.5 transition"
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

        <div className="relative flex items-center justify-center my-4">
          <span className="h-px bg-slate-800 flex-1" />
          <span className="px-3 text-xs text-slate-500">or staff credentials</span>
          <span className="h-px bg-slate-800 flex-1" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Staff Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@bandhanika.com"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
              Admin Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-rose-500 text-sm"
            />
          </div>

          {showTotpField && (
            <div>
              <label className="block text-xs font-semibold text-amber-300 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                <span>TOTP 2FA Verification Code</span>
                <span className="text-[10px] lowercase text-slate-400">authenticator app</span>
              </label>
              <input
                type="text"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="6-digit code (e.g. 123456)"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-amber-600/80 text-white placeholder-slate-500 font-mono tracking-widest text-center text-sm focus:outline-none focus:border-amber-400"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 px-4 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-medium text-sm transition-colors shadow-lg shadow-rose-950 flex items-center justify-center space-x-2"
          >
            {loading ? (
              <span className="inline-block animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
            ) : (
              <span>Sign In to Admin Console</span>
            )}
          </button>
        </form>

        {demoEnabled && (
          <div className="mt-5 pt-4 border-t border-slate-800 space-y-3">
            <div className="text-center">
              <button
                type="button"
                onClick={() => setDemoExpanded((v) => !v)}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300 underline"
              >
                Use demo admin credentials
              </button>
            </div>

            {demoExpanded && (
              <div className="rounded-lg border border-amber-800/60 bg-slate-950 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-[11px] text-amber-200">
                  <span>Demo Super Admin (testing only)</span>
                  <button
                    type="button"
                    onClick={() => {
                      setDemoEmailInput(demoAdminEmail);
                      setDemoPasswordInput(demoAdminPassword);
                    }}
                    className="px-2 py-0.5 rounded bg-amber-900/60 hover:bg-amber-800 text-amber-200 font-semibold"
                  >
                    fill
                  </button>
                </div>
                <div className="text-[11px] text-slate-400 font-mono">
                  {demoAdminEmail} / {demoAdminPassword}
                </div>
                <form onSubmit={handleDemoAdminSubmit} className="space-y-2">
                  <input
                    type="email"
                    required
                    value={demoEmailInput}
                    onChange={(e) => setDemoEmailInput(e.target.value)}
                    placeholder="Demo admin email"
                    className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <input
                    type="password"
                    required
                    value={demoPasswordInput}
                    onChange={(e) => setDemoPasswordInput(e.target.value)}
                    placeholder="Demo admin password"
                    className="w-full px-3 py-2 rounded bg-slate-900 border border-slate-700 text-xs text-white"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2 px-3 rounded bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold"
                  >
                    Sign in as Demo Admin
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-800 text-center">
          <p className="text-xs text-slate-500">
            Forgot credentials or locked out? Contact your Super Administrator.
          </p>
        </div>
      </div>
    </div>
  );
};
