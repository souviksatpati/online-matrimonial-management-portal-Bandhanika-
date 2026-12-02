import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import {
  Users,
  Search,
  Heart,
  MessageCircle,
  User,
  UserPlus,
  Shield,
  Lock,
  LogOut,
} from 'lucide-react';
import { Sheet } from '../ui/Sheet.js';

export const BottomNav: React.FC = () => {
  const { user, requestSignOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [profileSheetOpen, setProfileSheetOpen] = useState(false);

  if (
    !user ||
    location.pathname === '/' ||
    location.pathname === '/login' ||
    location.pathname === '/dev-login' ||
    location.pathname.startsWith('/admin')
  ) {
    return null;
  }

  const navItems = [
    { label: 'Matches', path: '/matches', icon: Users },
    { label: 'Search', path: '/search', icon: Search },
    { label: 'Interests', path: '/interests', icon: Heart },
    { label: 'Messages', path: '/connections', icon: MessageCircle },
  ];

  const isProfileActive =
    profileSheetOpen ||
    location.pathname === '/account' ||
    location.pathname.startsWith('/settings/');

  return (
    <>
      <nav
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg px-2 pt-1.5 pb-safe flex items-center justify-around gap-1"
        aria-label="Mobile Bottom Navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={item.path}
              to={item.path}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-1.5 rounded-xl transition-colors ${
                isActive
                  ? 'text-[#C81E3D] bg-rose-50/70 font-bold'
                  : 'text-slate-600 hover:text-slate-900 font-medium'
              }`}
            >
              <Icon className={`w-5 h-5 ${isActive ? 'text-[#C81E3D]' : 'text-slate-500'}`} />
              <span className="text-[11px] leading-tight mt-0.5">{item.label}</span>
            </Link>
          );
        })}

        <button
          type="button"
          id="bottom-nav-profile-btn"
          onClick={() => setProfileSheetOpen(true)}
          aria-expanded={profileSheetOpen}
          className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] py-1 px-1.5 rounded-xl transition-colors ${
            isProfileActive
              ? 'text-[#C81E3D] bg-rose-50/70 font-bold'
              : 'text-slate-600 hover:text-slate-900 font-medium'
          }`}
        >
          <User className={`w-5 h-5 ${isProfileActive ? 'text-[#C81E3D]' : 'text-slate-500'}`} />
          <span className="text-[11px] leading-tight mt-0.5">Profile</span>
        </button>
      </nav>

      <Sheet
        open={profileSheetOpen}
        onClose={() => setProfileSheetOpen(false)}
        title="Profile & Account"
        mobileVariant="bottom"
      >
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={() => {
              setProfileSheetOpen(false);
              if (location.pathname === '/dashboard') {
                window.dispatchEvent(new CustomEvent('bandhanika:open-wizard'));
              } else {
                navigate('/dashboard#details-panel');
              }
            }}
            className="w-full flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-xl bg-rose-50 text-[#C81E3D] font-bold text-sm text-left"
          >
            <UserPlus className="w-5 h-5 shrink-0" />
            <span>Enter / Change Your Details</span>
          </button>

          <Link
            to="/account"
            onClick={() => setProfileSheetOpen(false)}
            className="w-full flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold text-sm"
          >
            <Shield className="w-5 h-5 text-rose-600 shrink-0" />
            <span>Account and security</span>
          </Link>

          <Link
            to="/settings/privacy"
            onClick={() => setProfileSheetOpen(false)}
            className="w-full flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-xl border border-slate-200 bg-white text-slate-800 font-semibold text-sm"
          >
            <Lock className="w-5 h-5 text-rose-600 shrink-0" />
            <span>Privacy settings</span>
          </Link>

          <button
            type="button"
            onClick={() => {
              setProfileSheetOpen(false);
              requestSignOut();
            }}
            className="w-full flex items-center gap-3 min-h-[48px] px-4 py-3 rounded-xl bg-slate-900 text-white font-bold text-sm text-left"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            <span>Sign out</span>
          </button>
        </div>
      </Sheet>
    </>
  );
};
