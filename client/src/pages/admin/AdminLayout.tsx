import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { adminService, AdminUser } from '../../services/adminService.js';
import { useSeoMeta } from '../../utils/useSeoMeta.js';

export const AdminLayout: React.FC = () => {
  useSeoMeta({
    title: 'Admin Control Center',
    noIndex: true,
  });
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    adminService
      .getMe()
      .then((res) => {
        setAdmin(res.admin);
      })
      .catch(() => {
        navigate('/admin/login');
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const handleLogout = async () => {
    await adminService.logout();
    navigate('/admin/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-slate-100">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-rose-500"></div>
      </div>
    );
  }

  const navItems = [
    { label: 'Dashboard', path: '/admin/dashboard', icon: '📊' },
    { label: 'Pending Profiles', path: '/admin/profiles', icon: '👤' },
    { label: 'Photo Queue', path: '/admin/photos', icon: '🖼️' },
    { label: 'Reports Queue', path: '/admin/reports', icon: '🛡️' },
    { label: 'Users & Moderation', path: '/admin/users', icon: '👥' },
    { label: 'Support & Tickets', path: '/admin/support', icon: '🎫' },
    { label: 'CMS & Settings', path: '/admin/cms', icon: '⚙️' },
    { label: 'Audit Trail', path: '/admin/audit-logs', icon: '📜' },
  ];
  if (admin?.role === 'profile_verification_admin' || admin?.role === 'super_admin') {
    navItems.splice(3, 0, { label: 'Verification Queue', path: '/admin/verification', icon: '🪪' });
  }
  if (admin?.role === 'payment_admin' || admin?.role === 'super_admin') {
    navItems.splice(6, 0, { label: 'Payments & Revenue', path: '/admin/payments', icon: '💳' });
  }

  return (
    <div className="min-h-screen-safe bg-slate-950 text-slate-100 flex flex-col lg:flex-row">
      {/* Mobile/Tablet Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar (Slide-in below 1024px, fixed column on lg+) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 transform transition-transform duration-200 lg:static lg:w-64 lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
      >
        <div className="p-4 pt-safe border-b border-slate-800 flex items-center justify-between">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xl font-bold bg-gradient-to-r from-rose-400 to-amber-400 bg-clip-text text-transparent">
                Bandhanika
              </span>
              <span className="text-xs bg-rose-950/80 text-rose-300 px-2 py-0.5 rounded border border-rose-800/60 font-semibold uppercase tracking-wider">
                Admin
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">Trust & Safety Portal</p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin menu"
            className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Admin profile snippet */}
        {admin && (
          <div className="px-4 py-3 bg-slate-850/60 border-b border-slate-800/80">
            <p className="text-sm font-medium text-slate-200 truncate">{admin.fullName}</p>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-xs bg-slate-800 text-amber-300 px-2 py-0.5 rounded font-mono">
                {admin.role.replace(/_/g, ' ')}
              </span>
            </div>
          </div>
        )}

        {/* Nav Links */}
        <nav className="p-3 space-y-1 flex-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive
                  ? 'bg-rose-950/60 text-rose-300 border border-rose-800/50'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                  }`}
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Logout */}
        <div className="p-3 border-t border-slate-800">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 bg-slate-800 hover:bg-rose-900/60 text-slate-300 hover:text-rose-200 rounded-lg text-sm font-medium border border-slate-700 hover:border-rose-700 transition-colors"
          >
            <span>🚪</span>
            <span>Sign Out Admin</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-y-auto bg-slate-950 min-h-screen-safe min-w-0">
        <header className="min-h-[56px] pt-safe border-b border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-3 bg-slate-900/60 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 shrink-0"
            >
              ☰
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-slate-200 truncate">
              {navItems.find((i) => i.path === location.pathname)?.label || 'Admin Control Panel'}
            </h1>
          </div>
          <div className="flex items-center space-x-2 text-xs text-slate-400 shrink-0">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="hidden sm:inline">System Operational</span>
          </div>
        </header>

        <div className="p-4 sm:p-6 flex-1 min-w-0">
          <Outlet context={{ admin }} />
        </div>
      </main>
    </div>
  );
};
