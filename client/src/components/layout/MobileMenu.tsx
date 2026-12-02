import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  X,
  Users,
  Search,
  Bookmark,
  Heart,
  MessageCircle,
  CreditCard,
  Bell,
  User,
  LogOut,
  LayoutDashboard,
} from 'lucide-react';

interface MobileMenuProps {
  open: boolean;
  onClose: () => void;
  onSignOut: () => void;
  unreadCount?: number;
}

export const MobileMenu: React.FC<MobileMenuProps> = ({
  open,
  onClose,
  onSignOut,
  unreadCount = 0,
}) => {
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const links = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Matches', path: '/matches', icon: Users },
    { label: 'Search', path: '/search', icon: Search },
    { label: 'Shortlist', path: '/shortlist', icon: Bookmark },
    { label: 'Interests', path: '/interests', icon: Heart },
    { label: 'Connections', path: '/connections', icon: MessageCircle },
    { label: 'Plans', path: '/plans', icon: CreditCard },
    { label: 'Notifications', path: '/notifications', icon: Bell, badge: unreadCount },
    { label: 'Account', path: '/account', icon: User },
  ];

  return (
    <div
      className="fixed inset-0 z-50 md:hidden bg-black/50 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile Navigation Menu"
      onClick={onClose}
    >
      <div
        className="fixed inset-y-0 right-0 w-[min(320px,88vw)] bg-[#FFFDF9] shadow-2xl border-l border-amber-100 flex flex-col overflow-hidden"
        style={{ height: '100dvh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 px-4 py-3 border-b border-amber-100 flex items-center justify-between pt-safe">
          <span className="text-base font-extrabold text-slate-900">Menu</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-600 hover:bg-rose-50 hover:text-rose-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {links.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onClose}
                className={`flex items-center justify-between gap-3 px-3.5 min-h-[44px] rounded-xl text-sm font-semibold transition ${
                  active
                    ? 'bg-rose-50 text-[#C81E3D]'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${active ? 'text-[#C81E3D]' : 'text-slate-500'}`} />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="px-2 py-0.5 text-xs font-bold rounded-full bg-[#C81E3D] text-white">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="shrink-0 p-3 border-t border-amber-100 pb-safe">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSignOut();
            }}
            className="w-full flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-rose-50 text-[#C81E3D] font-bold text-sm hover:bg-rose-100 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    </div>
  );
};
