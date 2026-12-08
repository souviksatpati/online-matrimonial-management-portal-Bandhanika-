import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { adminService } from '../../services/adminService.js';
import logoImg from '../../assets/brand/logo.png';

export const AdminLoginPage: React.FC = () => {
  const [adminId, setAdminId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const [showTotpField, setShowTotpField] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await adminService.login(adminId.trim(), password, totpCode || undefined);
      navigate('/admin/dashboard');
    } catch (err: any) {
      const msg = err.message || 'Invalid Admin ID or password';
      if (msg.toLowerCase().includes('totp') || msg.toLowerCase().includes('2fa')) {
        setShowTotpField(true);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Matching Bandhanika Top Bar */}
      <header className="bg-[#FFFDF9] border-b border-amber-100/90 h-14 px-4 sm:px-6 flex items-center justify-between">
        <Link to="/" className="inline-flex items-center gap-2">
          <img src={logoImg} alt="Bandhanika" className="h-8 w-auto object-contain" width={84} height={32} />
        </Link>
        <Link to="/login" className="text-xs font-semibold text-slate-600 hover:text-rose-700">
          Back to member sign-in
        </Link>
      </header>

      <div className="flex-1 flex flex-col items-center justify-center p-4 py-8">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center gap-2 mb-2">
              <img src={logoImg} alt="Bandhanika" className="h-9 w-auto object-contain" width={92} height={36} />
              <span className="text-[11px] bg-rose-50 text-[#C81E3D] px-2 py-0.5 rounded border border-rose-200 font-bold uppercase">
                Admin
              </span>
            </div>
            <h1 className="text-xl font-bold text-slate-900">Administration Portal</h1>
            <p className="text-xs text-slate-500 mt-1">Authorized staff only. All actions are audited.</p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Admin ID
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={adminId}
                onChange={(e) => setAdminId(e.target.value)}
                placeholder="Enter Admin ID"
                className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-white border border-slate-300 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {showTotpField && (
              <div>
                <label className="block text-xs font-semibold text-amber-800 uppercase tracking-wider mb-1.5 flex items-center justify-between">
                  <span>TOTP 2FA Verification Code</span>
                  <span className="text-[10px] lowercase text-slate-500">authenticator app</span>
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="6-digit code (e.g. 123456)"
                  className="w-full px-3.5 py-2.5 rounded-lg bg-white border border-amber-400 text-slate-900 placeholder-slate-400 font-mono tracking-widest text-center text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-lg bg-[#C81E3D] hover:bg-[#9F1239] disabled:opacity-50 text-white font-semibold text-sm transition-colors shadow-xs flex items-center justify-center space-x-2"
            >
              {loading ? (
                <span className="inline-block animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></span>
              ) : (
                <span>Sign In to Admin Console</span>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
