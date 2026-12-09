import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.js';
import { Navbar } from './components/layout/Navbar.js';
import { ProtectedRoute } from './components/ProtectedRoute.js';
import { LandingPage } from './pages/home/LandingPage.js';
import { PublicHeader } from './components/layout/PublicHeader.js';
import { PublicFooter } from './components/layout/PublicFooter.js';
import { BottomNav } from './components/layout/BottomNav.js';
import { LanguageProvider } from './i18n/LanguageContext.js';
import { HeartLoader } from './components/ui/HeartLoader.js';

const lazyPage = <T extends React.ComponentType<any>>(
  loader: () => Promise<Record<string, T>>,
  exportName: string
) => React.lazy(() => loader().then((m) => ({ default: m[exportName]! })));

const LoginPage = lazyPage(() => import('./pages/auth/LoginPage.js'), 'LoginPage');
const DashboardPage = lazyPage(() => import('./pages/dashboard/DashboardPage.js'), 'DashboardPage');
const AccountPage = lazyPage(() => import('./pages/account/AccountPage.js'), 'AccountPage');
const MatchesPage = lazyPage(() => import('./pages/matches/MatchesPage.js'), 'MatchesPage');
const SearchPage = lazyPage(() => import('./pages/search/SearchPage.js'), 'SearchPage');
const PublicProfilePage = lazyPage(() => import('./pages/profile/PublicProfilePage.js'), 'PublicProfilePage');
const ShortlistPage = lazyPage(() => import('./pages/shortlist/ShortlistPage.js'), 'ShortlistPage');
const InterestsPage = lazyPage(() => import('./pages/interests/InterestsPage.js'), 'InterestsPage');
const ConnectionsPage = lazyPage(() => import('./pages/connections/ConnectionsPage.js'), 'ConnectionsPage');
const MessagesPage = lazyPage(() => import('./pages/messages/MessagesPage.js'), 'MessagesPage');
const NotificationsPage = lazyPage(() => import('./pages/notifications/NotificationsPage.js'), 'NotificationsPage');
const AdminLayout = lazyPage(() => import('./pages/admin/AdminLayout.js'), 'AdminLayout');
const AdminLoginPage = lazyPage(() => import('./pages/admin/AdminLoginPage.js'), 'AdminLoginPage');
const AdminDashboardPage = lazyPage(() => import('./pages/admin/AdminDashboardPage.js'), 'AdminDashboardPage');
const AdminProfilesPage = lazyPage(() => import('./pages/admin/AdminProfilesPage.js'), 'AdminProfilesPage');
const AdminReportsPage = lazyPage(() => import('./pages/admin/AdminReportsPage.js'), 'AdminReportsPage');
const AdminUsersPage = lazyPage(() => import('./pages/admin/AdminUsersPage.js'), 'AdminUsersPage');
const AdminSupportPage = lazyPage(() => import('./pages/admin/AdminSupportPage.js'), 'AdminSupportPage');
const AdminAuditLogsPage = lazyPage(() => import('./pages/admin/AdminAuditLogsPage.js'), 'AdminAuditLogsPage');
const FamilyAccessPage = lazyPage(() => import('./pages/delegates/FamilyAccessPage.js'), 'FamilyAccessPage');
const PrivacySettingsPage = lazyPage(() => import('./pages/settings/PrivacySettingsPage.js'), 'PrivacySettingsPage');
const NotificationPreferencesPage = lazyPage(() => import('./pages/settings/NotificationPreferencesPage.js'), 'NotificationPreferencesPage');
const AccountSettingsPage = lazyPage(() => import('./pages/settings/AccountSettingsPage.js'), 'AccountSettingsPage');
const BlockedUsersPage = lazyPage(() => import('./pages/settings/BlockedUsersPage.js'), 'BlockedUsersPage');
const HelpPage = lazyPage(() => import('./pages/help/HelpPage.js'), 'HelpPage');
const PlansPage = lazyPage(() => import('./pages/plans/PlansPage.js'), 'PlansPage');
const PaymentHistoryPage = lazyPage(() => import('./pages/plans/PaymentHistoryPage.js'), 'PaymentHistoryPage');
const AdminPaymentsPage = lazyPage(() => import('./pages/admin/AdminPaymentsPage.js'), 'AdminPaymentsPage');
const AboutPage = lazyPage(() => import('./pages/public/AboutPage.js'), 'AboutPage');
const HowItWorksPage = lazyPage(() => import('./pages/public/HowItWorksPage.js'), 'HowItWorksPage');
const SuccessStoriesPage = lazyPage(() => import('./pages/public/SuccessStoriesPage.js'), 'SuccessStoriesPage');
const ContactPage = lazyPage(() => import('./pages/public/ContactPage.js'), 'ContactPage');
const FaqPage = lazyPage(() => import('./pages/public/FaqPage.js'), 'FaqPage');
const PrivacyPolicyPage = lazyPage(() => import('./pages/public/PrivacyPolicyPage.js'), 'PrivacyPolicyPage');
const TermsOfServicePage = lazyPage(() => import('./pages/public/TermsOfServicePage.js'), 'TermsOfServicePage');
const SafetyCenterPage = lazyPage(() => import('./pages/public/SafetyCenterPage.js'), 'SafetyCenterPage');
const GrievancePage = lazyPage(() => import('./pages/public/GrievancePage.js'), 'GrievancePage');

const AppLayout: React.FC = () => {
  const location = useLocation();
  const [wakingUp, setWakingUp] = React.useState(false);

  React.useEffect(() => {
    const handler = (e: Event) => {
      setWakingUp(Boolean((e as CustomEvent<boolean>).detail));
    };
    window.addEventListener('bandhanika:waking-up', handler);
    return () => window.removeEventListener('bandhanika:waking-up', handler);
  }, []);
  const isLanding = location.pathname === '/';
  const isDashboard = location.pathname === '/dashboard';
  const isAdmin = location.pathname.startsWith('/admin');
  const isMarketingPage = [
    '/about',
    '/how-it-works',
    '/success-stories',
    '/contact',
    '/faq',
    '/privacy',
    '/terms',
    '/safety',
    '/grievance',
  ].includes(location.pathname);

  return (
    <div
      className={`min-h-screen-safe flex flex-col overflow-x-clip bg-slate-50 text-slate-900 ${isDashboard ? 'h-[100dvh] h-[100svh] overflow-hidden' : ''
        }`}
    >
      {isMarketingPage ? (
        <PublicHeader />
      ) : (
        !isLanding && !isAdmin && <Navbar />
      )}

      <main className={`flex-1 min-w-0 ${isDashboard ? 'h-full overflow-hidden' : ''} ${!isLanding && !isAdmin && !isMarketingPage ? 'pb-20 md:pb-0' : ''}`}>
        {wakingUp && <HeartLoader variant="overlay" label="Waking up Bandhanika, one moment..." />}
        <Suspense fallback={<HeartLoader variant="page" label="Loading Bandhanika..." />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/register" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/google-signup" element={<Navigate to="/login" replace />} />
            <Route path="/verify-otp" element={<Navigate to="/login" replace />} />
            <Route path="/login-otp" element={<Navigate to="/login" replace />} />
            <Route path="/forgot-password" element={<Navigate to="/login" replace />} />
            <Route path="/reset-password" element={<Navigate to="/login" replace />} />

            {/* Public CMS & Marketing Pages */}
            <Route path="/about" element={<AboutPage />} />
            <Route path="/how-it-works" element={<HowItWorksPage />} />
            <Route path="/success-stories" element={<SuccessStoriesPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/privacy" element={<PrivacyPolicyPage />} />
            <Route path="/terms" element={<TermsOfServicePage />} />
            <Route path="/safety" element={<SafetyCenterPage />} />
            <Route path="/grievance" element={<GrievancePage />} />

            {/* Protected Routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/account"
              element={
                <ProtectedRoute>
                  <AccountPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/matches"
              element={
                <ProtectedRoute>
                  <MatchesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/search"
              element={
                <ProtectedRoute>
                  <SearchPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profiles/:matrimonyId"
              element={
                <ProtectedRoute>
                  <PublicProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/shortlist"
              element={
                <ProtectedRoute>
                  <ShortlistPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/interests"
              element={
                <ProtectedRoute>
                  <InterestsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/messages"
              element={
                <ProtectedRoute>
                  <MessagesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/connections"
              element={
                <ProtectedRoute>
                  <ConnectionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <NotificationsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/verification" element={<Navigate to="/account" replace />} />
            <Route
              path="/family-access"
              element={
                <ProtectedRoute>
                  <FamilyAccessPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings/privacy"
              element={
                <ProtectedRoute>
                  <PrivacySettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings/notifications"
              element={
                <ProtectedRoute>
                  <NotificationPreferencesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings/account"
              element={
                <ProtectedRoute>
                  <AccountSettingsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/settings/blocked"
              element={
                <ProtectedRoute>
                  <BlockedUsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/plans"
              element={
                <ProtectedRoute>
                  <PlansPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/payment-history"
              element={
                <ProtectedRoute>
                  <PaymentHistoryPage />
                </ProtectedRoute>
              }
            />
            <Route path="/help" element={<HelpPage />} />

            {/* Admin Portal (Step 7) */}
            <Route path="/admin" element={<AdminLoginPage />} />
            <Route path="/admin/login" element={<AdminLoginPage />} />
            <Route path="/admin" element={<AdminLayout />}>
              <Route path="dashboard" element={<AdminDashboardPage />} />
              <Route path="profiles" element={<AdminProfilesPage />} />
              <Route path="photos" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="verification" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="support" element={<AdminSupportPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="cms" element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="audit-logs" element={<AdminAuditLogsPage />} />
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>

      {/* Public Footer on Marketing Pages */}
      {isMarketingPage && <PublicFooter />}

      {/* Mobile Bottom Navigation for logged-in applicants */}
      <BottomNav />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppLayout />
        </BrowserRouter>
      </AuthProvider>
    </LanguageProvider>
  );
};

