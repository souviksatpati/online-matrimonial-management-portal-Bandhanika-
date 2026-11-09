import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { Heart, LogOut, ShieldCheck, User as UserIcon } from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-rose-600 font-bold text-xl tracking-tight">
          <Heart className="w-6 h-6 fill-rose-600" />
          <span>Bandhan<span className="text-slate-800 text-sm font-semibold ml-1.5 px-2 py-0.5 bg-slate-100 rounded">Applicant Portal</span></span>
        </Link>

        <nav className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-4">
              <div className="hidden sm:flex flex-col text-right">
                <span className="text-sm font-medium text-slate-900">{user.fullName}</span>
                <span className="text-xs text-slate-500 font-mono flex items-center gap-1 justify-end">
                  ID: {user.matrimonyId}
                  {user.verificationLevel >= 1 && (
                    <span className="inline-flex items-center text-emerald-600 font-semibold" title="Contact Verified">
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </span>
                  )}
                </span>
              </div>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition"
                aria-label="Log out"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 text-sm font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-50 rounded-md"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 text-sm font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md shadow-sm transition"
              >
                <UserIcon className="w-4 h-4" />
                <span>Register</span>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};

