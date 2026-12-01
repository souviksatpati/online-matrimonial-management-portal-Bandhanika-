import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { BRAND } from '../../content/brand.js';
import { User, Shield, LogOut, UserPlus, Pencil, Bell, ShieldCheck, UsersRound, Lock, SlidersHorizontal, Ban, HelpCircle, CreditCard } from 'lucide-react';
import logoImg from '../../assets/brand/logo.png';
import { profileService } from '../../features/profile/profileService.js';
import { interactionService } from '../../services/interactionService.js';

export const Navbar: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string>('not_started');
  const [completenessPercent, setCompletenessPercent] = useState<number>(0);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const isPreviewSignedIn = location.search.includes('preview=signed_in');

  // Sync unread notifications count
  useEffect(() => {
    if (!user || isPreviewSignedIn) {
      setUnreadCount(0);
      return;
    }
    let active = true;
    const loadNotifications = async () => {
      try {
        const res = await interactionService.getNotifications();
        if (active) setUnreadCount(res.unreadCount || 0);
      } catch {
        // Ignore network/auth errors in header polling
      }
    };
    loadNotifications();
    const interval = setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [user, isPreviewSignedIn, location.pathname]);

  // Sync profile draft completeness for dynamic header button label
  useEffect(() => {
    if (!user) return;
    let active = true;

    const checkDraft = async () => {
      try {
        const draft = await profileService.getProfile(user.id);
        if (active && draft) {
          setProfileStatus(draft.profileStatus);
          setCompletenessPercent(draft.completenessPercent || 0);
        }
      } catch {
        // Ignore
      }
    };

    checkDraft();
    const interval = setInterval(checkDraft, 2000); // Poll for live header percentage updates
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [user]);

  // Close account menu on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    if (user) {
      await profileService.clearDraft(user.id);
    }
    await logout();
    navigate('/login');
  };

  const handleHeaderDetailsClick = () => {
    if (location.pathname === '/dashboard') {
      const panel = document.getElementById('details-panel');
      if (panel) {
        panel.scrollIntoView({ behavior: 'smooth' });
      }
      window.dispatchEvent(new CustomEvent('bandhanika:open-wizard'));
    } else {
      navigate('/dashboard#details-panel');
    }
  };

  const isPublishedState = ['published_preview', 'ACTIVE', 'PENDING_APPROVAL', 'APPROVED'].includes(profileStatus);

  // Determine dynamic button label
  const getButtonLabel = () => {
    if (isPublishedState || completenessPercent === 100) {
      return 'Edit Your Details';
    }
    if (completenessPercent > 0) {
      return `Continue Your Details (${completenessPercent}%)`;
    }
    return 'Enter Your Details';
  };

  const isEditing = isPublishedState || completenessPercent === 100;
  const isDashboard = location.pathname === '/dashboard';

  if (isDashboard) {
    return (
      <header className="absolute top-0 left-0 right-0 z-30 bg-transparent border-none pointer-events-none">
        <div className="w-full px-4 sm:px-6 lg:px-8 pt-3 sm:pt-4 flex items-center justify-between pointer-events-auto">
          {/* Bandhanika Brand Logo inside ivory/white card */}
          <Link
            to="/"
            className="inline-flex items-center bg-[#FFFDF9]/95 backdrop-blur-md rounded-2xl px-3 sm:px-4 py-1.5 sm:py-2 shadow-md border border-amber-100/80 transition-transform duration-200 hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-rose-500"
            aria-label={BRAND.name}
          >
            <img
              src={logoImg}
              alt={BRAND.name}
              className="h-[52px] sm:h-16 md:h-[68px] w-auto object-contain"
              width={116}
              height={68}
            />
          </Link>

          {/* Right Navigation Area */}
          <nav className="flex items-center gap-2.5 sm:gap-3">
            {user ? (
              <div className="flex items-center gap-2.5 sm:gap-3">
                {/* Discovery Navigation Links */}
                <div className="hidden md:flex items-center gap-1 bg-[#FFFDF9]/95 backdrop-blur-md rounded-xl px-2 py-1 shadow-md border border-amber-100/80">
                  <Link
                    to="/matches"
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-[#C81E3D] hover:bg-rose-50/70 transition"
                  >
                    Matches
                  </Link>
                  <Link
                    to="/search"
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-[#C81E3D] hover:bg-rose-50/70 transition"
                  >
                    Search
                  </Link>
                  <Link
                    to="/shortlist"
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-[#C81E3D] hover:bg-rose-50/70 transition"
                  >
                    Shortlist
                  </Link>
                  <Link
                    to="/interests"
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-[#C81E3D] hover:bg-rose-50/70 transition"
                  >
                    Interests
                  </Link>
                  <Link
                    to="/connections"
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 hover:text-[#C81E3D] hover:bg-rose-50/70 transition"
                  >
                    Connections
                  </Link>
                  <Link
                    to="/plans"
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-amber-700 bg-amber-50/80 hover:text-amber-800 hover:bg-amber-100 transition border border-amber-200/60"
                  >
                    Plans
                  </Link>
                </div>

                {/* Notification Bell */}
                <Link
                  to="/notifications"
                  aria-label="Notifications"
                  className="relative inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#FFFDF9]/95 backdrop-blur-md text-slate-700 hover:text-[#C81E3D] shadow-md border border-amber-100/80 transition"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C81E3D] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>

                {/* Primary Action Button: "Enter Your Details" (min 44px, solid crimson, dynamic label) */}
                <button
                  type="button"
                  id="header-enter-details-btn"
                  onClick={handleHeaderDetailsClick}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 bg-[#C81E3D] hover:bg-[#b01633] active:bg-[#991129] text-white text-xs sm:text-sm font-bold rounded-xl shadow-lg border border-rose-400/30 transition focus:outline-none focus:ring-4 focus:ring-rose-500/40"
                >
                  {isEditing ? (
                    <Pencil className="w-4 h-4 text-white shrink-0" />
                  ) : (
                    <UserPlus className="w-4 h-4 text-white shrink-0" />
                  )}
                  <span className="truncate max-w-[200px] sm:max-w-none">{getButtonLabel()}</span>
                </button>

                {/* Round Account Icon Menu (Strictly shows NO name, ID, or email) */}
                <div className="relative" ref={menuRef}>
                  <button
                    type="button"
                    id="account-menu-trigger"
                    onClick={() => setMenuOpen((prev) => !prev)}
                    className="w-11 h-11 rounded-full bg-[#FFFDF9]/95 hover:bg-white border border-amber-100/80 shadow-md flex items-center justify-center text-slate-800 transition focus:outline-none focus:ring-2 focus:ring-rose-500"
                    aria-label="Account and security menu"
                    aria-haspopup="true"
                    aria-expanded={menuOpen}
                  >
                    <User className="w-5 h-5 text-slate-700" />
                  </button>

                  {/* Account, verification, family access, and sign-out actions */}
                  {menuOpen && (
                    <div
                      className="absolute right-0 mt-2 w-52 bg-[#FFFDF9] rounded-xl shadow-xl border border-amber-100/90 py-1.5 z-50 text-left focus:outline-none animate-in fade-in slide-in-from-top-1 duration-150"
                      role="menu"
                      aria-orientation="vertical"
                      aria-labelledby="account-menu-trigger"
                    >
                      <Link
                        to="/account"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <Shield className="w-4 h-4 text-rose-600" />
                        <span>Account and security</span>
                      </Link>

                      <Link
                        to="/verification"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <ShieldCheck className="w-4 h-4 text-rose-600" />
                        <span>Verification</span>
                      </Link>

                      <Link
                        to="/family-access"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <UsersRound className="w-4 h-4 text-rose-600" />
                        <span>Family access</span>
                      </Link>

                      <Link
                        to="/settings/privacy"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <Lock className="w-4 h-4 text-rose-600" />
                        <span>Privacy & Visibility</span>
                      </Link>

                      <Link
                        to="/settings/notifications"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <SlidersHorizontal className="w-4 h-4 text-rose-600" />
                        <span>Alerts & Channels</span>
                      </Link>

                      <Link
                        to="/settings/blocked"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <Ban className="w-4 h-4 text-rose-600" />
                        <span>Blocked Members</span>
                      </Link>

                      <Link
                        to="/plans"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <CreditCard className="w-4 h-4 text-amber-600" />
                        <span>Membership Plans</span>
                      </Link>

                      <Link
                        to="/payment-history"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <CreditCard className="w-4 h-4 text-slate-500" />
                        <span>Billing & Invoices</span>
                      </Link>

                      <Link
                        to="/help"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-rose-50/60 hover:text-slate-900 transition"
                        role="menuitem"
                      >
                        <HelpCircle className="w-4 h-4 text-rose-600" />
                        <span>Help & Support</span>
                      </Link>

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-50/60 transition text-left"
                        role="menuitem"
                      >
                        <LogOut className="w-4 h-4 text-rose-600" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </nav>
        </div>
      </header>
    );
  }

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between">
        {/* Bandhanika Brand Logo */}
        <Link to="/" className="flex items-center py-1 group" aria-label={BRAND.name}>
          <img
            src={logoImg}
            alt={BRAND.name}
            className="h-11 sm:h-14 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            width={95}
            height={56}
          />
        </Link>

        {/* Right Navigation Area */}
        <nav className="flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-3">
              <div className="hidden md:flex items-center gap-1 mr-1">
                <Link
                  to="/dashboard"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/dashboard' ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Dashboard
                </Link>
                <Link
                  to="/matches"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/matches' ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Matches
                </Link>
                <Link
                  to="/search"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/search' ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Search
                </Link>
                <Link
                  to="/shortlist"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/shortlist' ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Shortlist
                </Link>
                <Link
                  to="/interests"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/interests' ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Interests
                </Link>
                <Link
                  to="/connections"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/connections' ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  Connections
                </Link>
                <Link
                  to="/plans"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/plans' ? 'text-amber-800 bg-amber-100' : 'text-amber-700 bg-amber-50 hover:bg-amber-100'
                    }`}
                >
                  Plans
                </Link>
              </div>
              <Link
                to="/notifications"
                aria-label="Notifications"
                className={`relative inline-flex items-center justify-center w-10 h-10 rounded-xl border transition ${location.pathname === '/notifications'
                  ? 'bg-rose-50 border-rose-200 text-[#C81E3D]'
                  : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                  }`}
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C81E3D] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </Link>
              {/* Primary Action Button: "Enter Your Details" (min 44px, solid crimson, dynamic label) */}
              <button
                type="button"
                id="header-enter-details-btn"
                onClick={handleHeaderDetailsClick}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 bg-[#C81E3D] hover:bg-[#b01633] active:bg-[#991129] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition focus:outline-none focus:ring-4 focus:ring-rose-500/40"
              >
                {isEditing ? (
                  <Pencil className="w-4 h-4 text-white shrink-0" />
                ) : (
                  <UserPlus className="w-4 h-4 text-white shrink-0" />
                )}
                <span className="truncate max-w-[200px] sm:max-w-none">{getButtonLabel()}</span>
              </button>

              {/* Round Account Icon Menu (Strictly shows NO name, ID, or email) */}
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  id="account-menu-trigger"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="w-11 h-11 rounded-full bg-slate-100 hover:bg-slate-200 border border-slate-300 flex items-center justify-center text-slate-700 transition focus:outline-none focus:ring-2 focus:ring-rose-500"
                  aria-label="Account and security menu"
                  aria-haspopup="true"
                  aria-expanded={menuOpen}
                >
                  <User className="w-5 h-5 text-slate-700" />
                </button>

                {/* Account, verification, family access, and sign-out actions */}
                {menuOpen && (
                  <div
                    className="absolute right-0 mt-2 w-52 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50 text-left focus:outline-none animate-in fade-in slide-in-from-top-1 duration-150"
                    role="menu"
                    aria-orientation="vertical"
                    aria-labelledby="account-menu-trigger"
                  >
                    <Link
                      to="/account"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <Shield className="w-4 h-4 text-rose-600" />
                      <span>Account and security</span>
                    </Link>

                    <Link
                      to="/verification"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <ShieldCheck className="w-4 h-4 text-rose-600" />
                      <span>Verification</span>
                    </Link>

                    <Link
                      to="/family-access"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <UsersRound className="w-4 h-4 text-rose-600" />
                      <span>Family access</span>
                    </Link>

                    <Link
                      to="/settings/privacy"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <Lock className="w-4 h-4 text-rose-600" />
                      <span>Privacy & Visibility</span>
                    </Link>

                    <Link
                      to="/settings/notifications"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <SlidersHorizontal className="w-4 h-4 text-rose-600" />
                      <span>Alerts & Channels</span>
                    </Link>

                    <Link
                      to="/settings/blocked"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <Ban className="w-4 h-4 text-rose-600" />
                      <span>Blocked Members</span>
                    </Link>

                    <Link
                      to="/plans"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <CreditCard className="w-4 h-4 text-amber-600" />
                      <span>Membership Plans</span>
                    </Link>

                    <Link
                      to="/payment-history"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <CreditCard className="w-4 h-4 text-slate-500" />
                      <span>Billing & Invoices</span>
                    </Link>

                    <Link
                      to="/help"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
                      role="menuitem"
                    >
                      <HelpCircle className="w-4 h-4 text-rose-600" />
                      <span>Help & Support</span>
                    </Link>

                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs sm:text-sm font-semibold text-rose-600 hover:bg-rose-50 transition text-left"
                      role="menuitem"
                    >
                      <LogOut className="w-4 h-4 text-rose-600" />
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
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
                <User className="w-4 h-4" />
                <span>Register</span>
              </Link>
            </div>
          )}
        </nav>
      </div>
    </header>
  );
};
