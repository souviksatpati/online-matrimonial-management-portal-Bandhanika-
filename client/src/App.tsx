import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.js';
import { Navbar } from './components/layout/Navbar.js';
import { ProtectedRoute } from './components/ProtectedRoute.js';
import { RegisterPage } from './pages/auth/RegisterPage.js';
import { GoogleSignupPage } from './pages/auth/GoogleSignupPage.js';
import { VerifyOtpPage } from './pages/auth/VerifyOtpPage.js';
import { LoginPage } from './pages/auth/LoginPage.js';
import { LoginOtpPage } from './pages/auth/LoginOtpPage.js';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage.js';
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage.js';
import { DashboardPage } from './pages/dashboard/DashboardPage.js';
import { AccountPage } from './pages/account/AccountPage.js';
import { LandingPage } from './pages/home/LandingPage.js';
import { MatchesPage } from './pages/matches/MatchesPage.js';
import { SearchPage } from './pages/search/SearchPage.js';
import { PublicProfilePage } from './pages/profile/PublicProfilePage.js';
import { ShortlistPage } from './pages/shortlist/ShortlistPage.js';
import { InterestsPage } from './pages/interests/InterestsPage.js';
import { ConnectionsPage } from './pages/connections/ConnectionsPage.js';
import { NotificationsPage } from './pages/notifications/NotificationsPage.js';
import { AdminLayout } from './pages/admin/AdminLayout.js';
import { AdminLoginPage } from './pages/admin/AdminLoginPage.js';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.js';
import { AdminProfilesPage } from './pages/admin/AdminProfilesPage.js';
import { AdminPhotosPage } from './pages/admin/AdminPhotosPage.js';
import { AdminReportsPage } from './pages/admin/AdminReportsPage.js';
import { AdminUsersPage } from './pages/admin/AdminUsersPage.js';
import { AdminSupportPage } from './pages/admin/AdminSupportPage.js';
import { AdminCmsPage } from './pages/admin/AdminCmsPage.js';
import { AdminAuditLogsPage } from './pages/admin/AdminAuditLogsPage.js';
import { AdminVerificationPage } from './pages/admin/AdminVerificationPage.js';
import { VerificationPage } from './pages/verification/VerificationPage.js';
import { FamilyAccessPage } from './pages/delegates/FamilyAccessPage.js';
import { PrivacySettingsPage } from './pages/settings/PrivacySettingsPage.js';
import { NotificationPreferencesPage } from './pages/settings/NotificationPreferencesPage.js';
import { AccountSettingsPage } from './pages/settings/AccountSettingsPage.js';
import { BlockedUsersPage } from './pages/settings/BlockedUsersPage.js';
import { HelpPage } from './pages/help/HelpPage.js';
import { PlansPage } from './pages/plans/PlansPage.js';
import { PaymentHistoryPage } from './pages/plans/PaymentHistoryPage.js';
import { AdminPaymentsPage } from './pages/admin/AdminPaymentsPage.js';

import { AboutPage } from './pages/public/AboutPage.js';
import { HowItWorksPage } from './pages/public/HowItWorksPage.js';
import { SuccessStoriesPage } from './pages/public/SuccessStoriesPage.js';
import { ContactPage } from './pages/public/ContactPage.js';
import { FaqPage } from './pages/public/FaqPage.js';
import { PrivacyPolicyPage } from './pages/public/PrivacyPolicyPage.js';
import { TermsOfServicePage } from './pages/public/TermsOfServicePage.js';
import { SafetyCenterPage } from './pages/public/SafetyCenterPage.js';
import { GrievancePage } from './pages/public/GrievancePage.js';

import { PublicHeader } from './components/layout/PublicHeader.js';
import { PublicFooter } from './components/layout/PublicFooter.js';
import { MobileBottomNav } from './components/layout/MobileBottomNav.js';
import { LanguageProvider } from './i18n/LanguageContext.js';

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
      className={`min-h-screen flex flex-col ${isAdmin ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        } ${isDashboard ? 'h-[100svh] overflow-hidden' : ''}`}
    >
      {isMarketingPage ? (
        <PublicHeader />
      ) : (
        !isLanding && !isAdmin && <Navbar />
      )}

      <main className={`flex-1 ${isDashboard ? 'h-full overflow-hidden' : ''} pb-14 md:pb-0`}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/google-signup" element={<GoogleSignupPage />} />
          <Route path="/verify-otp" element={<VerifyOtpPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/login-otp" element={<LoginOtpPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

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
      </main>

      {/* Public Footer on Marketing Pages */}
      {isMarketingPage && <PublicFooter />}

      {/* Mobile Bottom Navigation for logged-in applicants */}
      <MobileBottomNav />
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

