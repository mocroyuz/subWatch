import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { GuestOnly, RequireAuth } from './components/layout/RouteGuards'
import { SiteLayout } from './components/layout/SiteLayout'
import { AuthProvider } from './context/AuthContext'
import { aboutContent } from './data/content'

const CorbelDashboard = lazy(() => import('./components/CorbelDashboard'))

const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })))
const FeaturesPage = lazy(() => import('./pages/FeaturesPage').then((module) => ({ default: module.FeaturesPage })))
const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))
const AlternativesPage = lazy(() => import('./pages/dashboard/AlternativesPage').then((module) => ({ default: module.AlternativesPage })))
const AnalyticsPage = lazy(() => import('./pages/dashboard/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))
const NotificationsPage = lazy(() => import('./pages/dashboard/NotificationsPage').then((module) => ({ default: module.NotificationsPage })))
const CancellationAssistantPage = lazy(() => import('./pages/dashboard/CancellationAssistantPage').then((module) => ({ default: module.CancellationAssistantPage })))
const SavingsPage = lazy(() => import('./pages/dashboard/SavingsPage').then((module) => ({ default: module.SavingsPage })))
const ImportPage = lazy(() => import('./pages/dashboard/ImportPage').then((module) => ({ default: module.ImportPage })))
const BillsPage = lazy(() => import('./pages/dashboard/BillsPage').then((module) => ({ default: module.BillsPage })))
const FamilyPage = lazy(() => import('./pages/dashboard/FamilyPage').then((module) => ({ default: module.FamilyPage })))
const PriceHistoryPage = lazy(() => import('./pages/dashboard/PriceHistoryPage').then((module) => ({ default: module.PriceHistoryPage })))
const InfoPage = lazy(() => import('./pages/info/InfoPage').then((module) => ({ default: module.InfoPage })))
const HelpPage = lazy(() => import('./pages/help/HelpPage').then((module) => ({ default: module.HelpPage })))
const PrivacyPage = lazy(() => import('./pages/legal/PrivacyPage').then((module) => ({ default: module.PrivacyPage })))
const TermsPage = lazy(() => import('./pages/legal/TermsPage').then((module) => ({ default: module.TermsPage })))
const CancellationCheckPage = lazy(() => import('./pages/pro/CancellationCheckPage').then((module) => ({ default: module.CancellationCheckPage })))
const UsagePage = lazy(() => import('./pages/pro/UsagePage').then((module) => ({ default: module.UsagePage })))
const RotationPage = lazy(() => import('./pages/pro/RotationPage').then((module) => ({ default: module.RotationPage })))
const PriceRadarPage = lazy(() => import('./pages/pro/PriceRadarPage').then((module) => ({ default: module.PriceRadarPage })))
const SplitPage = lazy(() => import('./pages/pro/SplitPage').then((module) => ({ default: module.SplitPage })))
const SavingsReportPage = lazy(() => import('./pages/pro/SavingsReportPage').then((module) => ({ default: module.SavingsReportPage })))
const DataPrivacyPage = lazy(() => import('./pages/dashboard/DataPrivacyPage').then((module) => ({ default: module.DataPrivacyPage })))
const LegalNoticePage = lazy(() => import('./pages/legal/LegalNoticePage').then((module) => ({ default: module.LegalNoticePage })))
const SalesTermsPage = lazy(() => import('./pages/legal/SalesTermsPage').then((module) => ({ default: module.SalesTermsPage })))
const PlanRequestPage = lazy(() => import('./pages/legal/PlanRequestPage').then((module) => ({ default: module.PlanRequestPage })))

function RouteLoading() {
  return (
    <div className="grid min-h-[45vh] place-items-center px-5 py-12" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-full border border-line bg-white px-4 py-3 text-sm text-ink-2 shadow-xs">
        <span className="size-4 animate-spin rounded-full border-2 border-[#dedede] border-t-[#171717]" aria-hidden="true" />
        Loading page…
      </div>
    </div>
  )
}

function CorbelPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <CorbelDashboard />
    </Suspense>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<RouteLoading />}>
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
              <Route path="legal-notice" element={<LegalNoticePage />} />
              <Route path="sales-terms" element={<SalesTermsPage />} />
              <Route path="cancel-subscription" element={<PlanRequestPage key="cancellation" kind="cancellation" />} />
              <Route path="withdraw" element={<PlanRequestPage key="withdrawal" kind="withdrawal" />} />
              <Route path="support" element={<Navigate to="/help" replace />} />
            </Route>

            <Route path="reset-password" element={<ResetPasswordPage />} />
            <Route path="settings" element={<Navigate to="/app/settings" replace />} />
            <Route path="setting" element={<Navigate to="/app/settings" replace />} />

            <Route path="app" element={<RequireAuth />}>
              {/* One Corbel shell owns the Overview, Price Tracker, subscriptions and calendar tabs. */}
              <Route index element={<CorbelPage />} />
              <Route path="settings" element={<CorbelPage />} />
              <Route path="price-tracker" element={<CorbelPage />} />
              <Route path="subscriptions" element={<CorbelPage />} />
              <Route path="calendar" element={<CorbelPage />} />
              {/* Other product pages keep their existing app layout. */}
              <Route element={<AppLayout />}>
                <Route path="alternatives" element={<AlternativesPage />} />
                <Route path="savings" element={<SavingsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="price-history" element={<PriceHistoryPage />} />
                <Route path="import" element={<ImportPage />} />
                <Route path="bills" element={<BillsPage />} />
                <Route path="family" element={<FamilyPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="cancellation-assistant" element={<CancellationAssistantPage />} />
                <Route path="cancellation-check" element={<CancellationCheckPage />} />
                <Route path="usage" element={<UsagePage />} />
                <Route path="rotation" element={<RotationPage />} />
                <Route path="price-radar" element={<PriceRadarPage />} />
                <Route path="split" element={<SplitPage />} />
                <Route path="savings-report" element={<SavingsReportPage />} />
                <Route path="data-privacy" element={<DataPrivacyPage />} />
              </Route>
            </Route>

            <Route element={<SiteLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}
