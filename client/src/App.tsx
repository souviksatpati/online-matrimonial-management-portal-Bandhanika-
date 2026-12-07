import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.js';
import { Navbar } from './components/layout/Navbar.js';
import { ProtectedRoute } from './components/ProtectedRoute.js';
import { LandingPage } from './pages/home/LandingPage.js';
import { PublicHeader } from './components/layout/PublicHeader.js';
import { PublicFooter } from './components/layout/PublicFooter.js';
import { BottomNav } from './components/layout/BottomNav.js';
import { LanguageProvider } from './i18n/LanguageContext.js';

const LoginPage = lazy(() => import('./pages/auth/LoginPage.js').then((m) => ({ default: m.LoginPage })));
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage.js').then((m) => ({ default: m.DashboardPage })));
const AccountPage = lazy(() => import('./pages/account/AccountPage.js').then((m) => ({ default: m.AccountPage })));
const MatchesPage = lazy(() => import('./pages/matches/MatchesPage.js').then((m) => ({ default: m.MatchesPage })));
const SearchPage = lazy(() => import('./pages/search/SearchPage.js').then((m) => ({ default: m.SearchPage })));
const PublicProfilePage = lazy(() => import('./pages/profile/PublicProfilePage.js').then((m) => ({ default: m.PublicProfilePage })));
const ShortlistPage = lazy(() => import('./pages/shortlist/ShortlistPage.js').then((m) => ({ default: m.ShortlistPage })));
const InterestsPage = lazy(() => import('./pages/interests/InterestsPage.js').then((m) => ({ default: m.InterestsPage })));
const ConnectionsPage = lazy(() => import('./pages/connections/ConnectionsPage.js').then((m) => ({ default: m.ConnectionsPage })));
const NotificationsPage = lazy(() => import('./pages/notifications/NotificationsPage.js').then((m) => ({ default: m.NotificationsPage })));
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.js').then((m) => ({ default: m.AdminLayout })));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage.js').then((m) => ({ default: m.AdminLoginPage })));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage.js').then((m) => ({ default: m.AdminDashboardPage })));
const AdminProfilesPage = lazy(() => import('./pages/admin/AdminProfilesPage.js').then((m) => ({ default: m.AdminProfilesPage })));
const AdminPhotosPage = lazy(() => import('./pages/admin/AdminPhotosPage.js').then((m) => ({ default: m.AdminPhotosPage })));
const AdminReportsPage = lazy(() => import('./pages/admin/AdminReportsPage.js').then((m) => ({ default: m.AdminReportsPage })));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage.js').then((m) => ({ default: m.AdminUsersPage })));
const AdminSupportPage = lazy(() => import('./pages/admin/AdminSupportPage.js').then((m) => ({ default: m.AdminSupportPage })));
const AdminCmsPage = lazy(() => import('./pages/admin/AdminCmsPage.js').then((m) => ({ default: m.AdminCmsPage })));
const AdminAuditLogsPage = lazy(() => import('./pages/admin/AdminAuditLogsPage.js').then((m) => ({ default: m.AdminAuditLogsPage })));
const AdminVerificationPage = lazy(() => import('./pages/admin/AdminVerificationPage.js').then((m) => ({ default: m.AdminVerificationPage })));
const VerificationPage = lazy(() => import('./pages/verification/VerificationPage.js').then((m) => ({ default: m.VerificationPage })));
const FamilyAccessPage = lazy(() => import('./pages/delegates/FamilyAccessPage.js').then((m) => ({ default: m.FamilyAccessPage })));
const PrivacySettingsPage = lazy(() => import('./pages/settings/PrivacySettingsPage.js').then((m) => ({ default: m.PrivacySettingsPage })));
const NotificationPreferencesPage = lazy(() => import('./pages/settings/NotificationPreferencesPage.js').then((m) => ({ default: m.NotificationPreferencesPage })));
const AccountSettingsPage = lazy(() => import('./pages/settings/AccountSettingsPage.js').then((m) => ({ default: m.AccountSettingsPage })));
const BlockedUsersPage = lazy(() => import('./pages/settings/BlockedUsersPage.js').then((m) => ({ default: m.BlockedUsersPage })));
const HelpPage = lazy(() => import('./pages/help/HelpPage.js').then((m) => ({ default: m.HelpPage })));
const PlansPage = lazy(() => import('./pages/plans/PlansPage.js').then((m) => ({ default: m.PlansPage })));
const PaymentHistoryPage = lazy(() => import('./pages/plans/PaymentHistoryPage.js').then((m) => ({ default: m.PaymentHistoryPage })));
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage.js').then((m) => ({ default: m.AdminPaymentsPage })));
const AboutPage = lazy(() => import('./pages/public/AboutPage.js').then((m) => ({ default: m.AboutPage })));
const HowItWorksPage = lazy(() => import('./pages/public/HowItWorksPage.js').then((m) => ({ default: m.HowItWorksPage })));
const SuccessStoriesPage = lazy(() => import('./pages/public/SuccessStoriesPage.js').then((m) => ({ default: m.SuccessStoriesPage })));
const ContactPage = lazy(() => import('./pages/public/ContactPage.js').then((m) => ({ default: m.ContactPage })));
const FaqPage = lazy(() => import('./pages/public/FaqPage.js').then((m) => ({ default: m.FaqPage })));
const PrivacyPolicyPage = lazy(() => import('./pages/public/PrivacyPolicyPage.js').then((m) => ({ default: m.PrivacyPolicyPage })));
const TermsOfServicePage = lazy(() => import('./pages/public/TermsOfServicePage.js').then((m) => ({ default: m.TermsOfServicePage })));
const SafetyCenterPage = lazy(() => import('./pages/public/SafetyCenterPage.js').then((m) => ({ default: m.SafetyCenterPage })));
const GrievancePage = lazy(() => import('./pages/public/GrievancePage.js').then((m) => ({ default: m.GrievancePage })));

const AppLayout: React.FC = () => {
  const location = useLocation();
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
      className={`min-h-screen-safe flex flex-col overflow-x-clip ${isAdmin ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        } ${isDashboard ? 'h-[100dvh] h-[100svh] overflow-hidden' : ''}`}
    >
      {isMarketingPage ? (
        <PublicHeader />
      ) : (
        !isLanding && !isAdmin && <Navbar />
      )}

      <main className={`flex-1 min-w-0 ${isDashboard ? 'h-full overflow-hidden' : ''} ${!isLanding && !isAdmin && !isMarketingPage ? 'pb-20 md:pb-0' : ''}`}>
        <Suspense fallback={<div className="py-16 text-center text-sm text-slate-500">Loading...</div>}>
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
            <Route
              path="/verification"
              element={
                <ProtectedRoute>
                  <VerificationPage />
                </ProtectedRoute>
              }
            />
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
              <Route path="photos" element={<AdminPhotosPage />} />
              <Route path="verification" element={<AdminVerificationPage />} />
              <Route path="reports" element={<AdminReportsPage />} />
              <Route path="users" element={<AdminUsersPage />} />
              <Route path="support" element={<AdminSupportPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="cms" element={<AdminCmsPage />} />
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

