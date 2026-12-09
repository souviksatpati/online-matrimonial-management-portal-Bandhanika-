import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.js';
import { User, Shield, LogOut, UserPlus, Pencil, Bell, UsersRound, Lock, SlidersHorizontal, Ban, HelpCircle, CreditCard, Menu } from 'lucide-react';
import logoImg from '../../assets/brand/logo.png';
import { MobileMenu } from './MobileMenu.js';
import { profileService } from '../../features/profile/profileService.js';
import { interactionService } from '../../services/interactionService.js';
import { api } from '../../services/api.js';

export const Navbar: React.FC = () => {
  const { user, requestSignOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileStatus, setProfileStatus] = useState<string>('not_started');
  const [completenessPercent, setCompletenessPercent] = useState<number>(0);
  const [profileLoaded, setProfileLoaded] = useState<boolean>(false);
  const [canPublishNow, setCanPublishNow] = useState<boolean>(false);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [unreadMessages, setUnreadMessages] = useState<number>(0);
  const menuRef = useRef<HTMLDivElement>(null);
  const isPreviewSignedIn = location.search.includes('preview=signed_in');

  // Sync unread notifications & messages count
  useEffect(() => {
    if (!user || isPreviewSignedIn) {
      setUnreadCount(0);
      setUnreadMessages(0);
      return;
    }
    let active = true;
    const loadNotifications = async () => {
      try {
        const [notifRes, msgRes] = await Promise.all([
          interactionService.getNotifications(),
          api.get('/messages/unread-count').catch(() => ({ data: { data: { unreadCount: 0 } } })),
        ]);
        if (active) {
          setUnreadCount(notifRes.unreadCount || 0);
          setUnreadMessages(msgRes.data?.data?.unreadCount || 0);
        }
      } catch {
        // Ignore network/auth errors in header polling
      }
    };
    loadNotifications();
    const interval = setInterval(loadNotifications, 20000);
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
          const ready = Boolean(
            draft.gender &&
              draft.dateOfBirth &&
              draft.maritalStatus &&
              draft.heightCm &&
              draft.religion &&
              draft.motherTongue &&
              draft.educationList?.length &&
              draft.careerList?.length &&
              draft.state &&
              draft.city &&
              draft.photos?.length
          );
          setCanPublishNow(ready && !['ACTIVE', 'PENDING_APPROVAL', 'APPROVED', 'published_preview'].includes(draft.profileStatus));
        }
      } catch {
        // Ignore
      } finally {
        if (active) setProfileLoaded(true);
      }
    };

    checkDraft();
    const handleProfileUpdated = (e: Event) => {
      const detail = (e as CustomEvent<{ profileStatus?: string; completenessPercent?: number }>).detail;
      if (!active || !detail) return;
      if (detail.profileStatus) setProfileStatus(detail.profileStatus);
      if (typeof detail.completenessPercent === 'number') setCompletenessPercent(detail.completenessPercent);
    };
    window.addEventListener('bandhanika:profile-updated', handleProfileUpdated);
    return () => {
      active = false;
      window.removeEventListener('bandhanika:profile-updated', handleProfileUpdated);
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

  const handleLogout = () => {
    setMenuOpen(false);
    setMobileMenuOpen(false);
    requestSignOut();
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

  // Determine dynamic button label (Returning-user logic: ONLY "Change Your Details" once confirmed/published)
  const getButtonLabel = () => {
    if (!profileLoaded) {
      return 'Loading profile...';
    }
    if (isPublishedState) {
      return 'Change Your Details';
    }
    if (completenessPercent > 0) {
      return `Continue Your Details (${completenessPercent}%)`;
    }
    return 'Enter Your Details';
  };

  const isEditing = isPublishedState;

  return (
    <header className={`bg-[#FFFDF9] border-b border-amber-100/90 sticky top-0 ${mobileMenuOpen ? 'z-50' : 'z-40'}`}>
      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 ${user ? 'h-14' : 'min-h-[64px] py-2'
          } flex items-center justify-between gap-2`}
      >
        {/* Bandhanika Brand Logo */}
        <Link
          to="/"
          className="inline-flex items-center min-h-[44px] min-w-[44px] py-1 px-1 group shrink-0 cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
          aria-label="Bandhanika, go to home page"
        >
          <img
            src={logoImg}
            alt="Bandhanika, go to home page"
            className="h-9 w-auto object-contain transition-transform duration-200 group-hover:scale-[1.02]"
            width={80}
            height={36}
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
                  to="/messages"
                  className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold transition ${location.pathname === '/messages' ? 'text-[#C81E3D] bg-rose-50' : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  <span>Messages</span>
                  {unreadMessages > 0 && (
                    <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#C81E3D] text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadMessages > 99 ? '99+' : unreadMessages}
                    </span>
                  )}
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
                className={`relative inline-flex items-center justify-center min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl border transition ${location.pathname === '/notifications'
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
              {canPublishNow && (
                <button
                  type="button"
                  onClick={() => navigate('/dashboard?step=7&wizard=true')}
                  className="hidden md:inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm transition"
                >
                  <span>Publish now</span>
                </button>
              )}
              {/* Primary Action Button on tablet/desktop (on phones it stays on the page, not in hamburger) */}
              <button
                type="button"
                id="header-enter-details-btn"
                onClick={handleHeaderDetailsClick}
                className="hidden md:inline-flex items-center gap-2 min-h-[44px] px-4 sm:px-5 py-2.5 bg-[#C81E3D] hover:bg-[#b01633] active:bg-[#991129] text-white text-xs sm:text-sm font-bold rounded-xl shadow-sm transition focus:outline-none focus:ring-4 focus:ring-rose-500/40"
              >
                {isEditing ? (
                  <Pencil className="w-4 h-4 text-white shrink-0" />
                ) : (
                  <UserPlus className="w-4 h-4 text-white shrink-0" />
                )}
                <span className="truncate max-w-[200px] sm:max-w-none">{getButtonLabel()}</span>
              </button>

              {/* Mobile Hamburger Menu Button */}
              <button
                type="button"
                id="mobile-menu-trigger"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={mobileMenuOpen}
                className="md:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Round Account Icon Menu (Desktop/Tablet) */}
              <div className="relative hidden md:block" ref={menuRef}>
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
                    className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-lg border border-slate-200 py-1.5 z-50 text-left focus:outline-none animate-in fade-in slide-in-from-top-1 duration-150"
                    role="menu"
                    aria-orientation="vertical"
                    aria-labelledby="account-menu-trigger"
                  >
                    <div className="px-4 py-2.5 border-b border-slate-100 mb-1">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {user.fullName || 'Member'}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {user.email}
                      </p>
                    </div>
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
                to="/"
                className="inline-flex items-center min-h-[44px] px-3 py-1.5 text-sm font-semibold text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                Back to home
              </Link>
            </div>
          )}
        </nav>
      </div>

      <MobileMenu
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onSignOut={handleLogout}
        unreadCount={unreadCount}
      />
    </header>
  );
};
