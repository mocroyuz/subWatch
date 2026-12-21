import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { GuestOnly, RequireAuth } from './components/layout/RouteGuards'
import { SiteLayout } from './components/layout/SiteLayout'
import { AuthProvider } from './context/AuthContext'
import { SubscriptionsProvider } from './context/SubscriptionsContext'
import { aboutContent } from './data/content'
import { LandingPage } from './pages/LandingPage'
import { FeaturesPage } from './pages/FeaturesPage'
import { AuthPage } from './pages/AuthPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { AlternativesPage } from './pages/dashboard/AlternativesPage'
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage'
import { NotificationsPage } from './pages/dashboard/NotificationsPage'
import { PriceTrackerPage } from './pages/dashboard/PriceTrackerPage'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { SubscriptionManagementPage } from './pages/dashboard/SubscriptionManagementPage'
import { SettingsPage } from './pages/dashboard/SettingsPage'
import { CancellationAssistantPage } from './pages/dashboard/CancellationAssistantPage'
import { SavingsPage } from './pages/dashboard/SavingsPage'
import { ImportPage } from './pages/dashboard/ImportPage'
import { BillsPage } from './pages/dashboard/BillsPage'
import { FamilyPage } from './pages/dashboard/FamilyPage'
import { PriceHistoryPage } from './pages/dashboard/PriceHistoryPage'
import { InfoPage } from './pages/info/InfoPage'
import { HelpPage } from './pages/help/HelpPage'
import { PrivacyPage } from './pages/legal/PrivacyPage'
import { TermsPage } from './pages/legal/TermsPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SubscriptionsProvider>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route element={<SiteLayout />}>
                <Route index element={<LandingPage />} />
              </Route>

              <Route path="login" element={<AuthPage mode="login" />} />
              <Route path="signup" element={<AuthPage mode="signup" />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Public pages stay reachable when signed in: users must always be able to read the legal texts. */}
            <Route element={<SiteLayout />}>
              <Route path="features" element={<FeaturesPage />} />
              <Route path="about" element={<InfoPage {...aboutContent} />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="help" element={<HelpPage />} />
              <Route path="support" element={<Navigate to="/help" replace />} />
            </Route>

            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="settings" element={<Navigate to="/app/settings" replace />} />
            <Route path="setting" element={<Navigate to="/app/settings" replace />} />

            <Route path="app" element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="price-tracker" element={<PriceTrackerPage />} />
                <Route path="alternatives" element={<AlternativesPage />} />
                <Route path="savings" element={<SavingsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="price-history" element={<PriceHistoryPage />} />
                <Route path="import" element={<ImportPage />} />
                <Route path="bills" element={<BillsPage />} />
                <Route path="family" element={<FamilyPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="cancellation-assistant" element={<CancellationAssistantPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="subscriptions" element={<SubscriptionManagementPage />} />
                <Route path="calendar" element={<SubscriptionManagementPage />} />
              </Route>
            </Route>

            <Route element={<SiteLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </SubscriptionsProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
