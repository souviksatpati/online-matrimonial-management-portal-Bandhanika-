import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { SignInCard } from '../../components/auth/SignInCard.js';
import { useAuth } from '../../context/AuthContext.js';
import logoImg from '../../assets/brand/logo.png';

export const LoginPage: React.FC = () => {
  const { user } = useAuth();
  if (user) {
    return <Navigate to="/dashboard" replace />;
  }
  return (
    <div className="w-full max-w-md mx-auto py-8 sm:py-12 px-2 sm:px-6">
      <div className="bg-white p-5 sm:p-8 rounded-xl shadow-sm border border-slate-200">
        <div className="text-center mb-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] min-w-[44px] mb-3 cursor-pointer rounded-lg p-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
            aria-label="Bandhanika, go to home page"
          >
            <img
              src={logoImg}
              alt="Bandhanika, go to home page"
              className="h-10 w-auto object-contain"
              width={96}
              height={40}
            />
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Sign in to Bandhanika
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Where Every Heart Finds Its Connection &middot; One-click Google sign-in &amp; sign-up
          </p>
        </div>

        <SignInCard />
      </div>

      <div className="mt-4 text-center">
        <Link
          to="/admin/login"
          className="text-xs font-medium text-slate-500 hover:text-slate-700 underline underline-offset-2"
        >
          Admin portal
        </Link>
      </div>
    </div>
  );
};
