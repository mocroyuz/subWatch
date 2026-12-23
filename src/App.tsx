import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { BootScreen } from './components/ui/BootScreen'
import { GuestOnly, RequireAuth, RequirePlan } from './components/layout/RouteGuards'
import { SiteLayout } from './components/layout/SiteLayout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AccessProvider } from './context/AccessContext'
import { LanguageProvider } from './context/LanguageContext'
import { aboutContent } from './data/content'
import { useFreshVersion } from './lib/freshVersion'

const CorbelDashboard = lazy(() => import('./components/CorbelDashboard'))

const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })))
const PricingPage = lazy(() => import('./pages/PricingPage').then((module) => ({ default: module.PricingPage })))
const CustomPlanPage = lazy(() => import('./pages/CustomPlanPage').then((module) => ({ default: module.CustomPlanPage })))
const FeaturesPage = lazy(() => import('./pages/FeaturesPage').then((module) => ({ default: module.FeaturesPage })))
const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))
const AnalyticsPage = lazy(() => import('./pages/dashboard/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))
const NotificationsPage = lazy(() => import('./pages/dashboard/NotificationsPage').then((module) => ({ default: module.NotificationsPage })))
const CancellationAssistantPage = lazy(() => import('./pages/dashboard/CancellationAssistantPage').then((module) => ({ default: module.CancellationAssistantPage })))
const SavingsPage = lazy(() => import('./pages/dashboard/SavingsPage').then((module) => ({ default: module.SavingsPage })))
const ImportPage = lazy(() => import('./pages/dashboard/ImportPage').then((module) => ({ default: module.ImportPage })))
const BillsPage = lazy(() => import('./pages/dashboard/BillsPage').then((module) => ({ default: module.BillsPage })))
const FamilyPage = lazy(() => import('./pages/dashboard/FamilyPage').then((module) => ({ default: module.FamilyPage })))
const InfoPage = lazy(() => import('./pages/info/InfoPage').then((module) => ({ default: module.InfoPage })))
const HelpPage = lazy(() => import('./pages/help/HelpPage').then((module) => ({ default: module.HelpPage })))
const PrivacyPage = lazy(() => import('./pages/legal/PrivacyPage').then((module) => ({ default: module.PrivacyPage })))
const TermsPage = lazy(() => import('./pages/legal/TermsPage').then((module) => ({ default: module.TermsPage })))
const CancellationCheckPage = lazy(() => import('./pages/pro/CancellationCheckPage').then((module) => ({ default: module.CancellationCheckPage })))
const UsagePage = lazy(() => import('./pages/pro/UsagePage').then((module) => ({ default: module.UsagePage })))
const RotationPage = lazy(() => import('./pages/pro/RotationPage').then((module) => ({ default: module.RotationPage })))
const SplitPage = lazy(() => import('./pages/pro/SplitPage').then((module) => ({ default: module.SplitPage })))
const SavingsReportPage = lazy(() => import('./pages/pro/SavingsReportPage').then((module) => ({ default: module.SavingsReportPage })))
const LegalNoticePage = lazy(() => import('./pages/legal/LegalNoticePage').then((module) => ({ default: module.LegalNoticePage })))
const SalesTermsPage = lazy(() => import('./pages/legal/SalesTermsPage').then((module) => ({ default: module.SalesTermsPage })))
const PlanRequestPage = lazy(() => import('./pages/legal/PlanRequestPage').then((module) => ({ default: module.PlanRequestPage })))

function RouteLoading() {
  return <BootScreen />
}

function CorbelPage() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <CorbelDashboard />
    </Suspense>
  )
}

const BOOT_ANIMATION_DURATION = 2200
const BOOT_HOLD_AFTER_FILL = 200
const BOOT_FADE_DURATION = 300

function isAuthPath(pathname: string) {
  return ['/login', '/signup', '/forgot-password', '/reset-password'].includes(pathname)
}

function isAppPath(pathname: string) {
  return pathname === '/app' || pathname.startsWith('/app/')
}

/** One boot layer covers full reloads and authentication-to-app handoffs. */
function BootController() {
  const { pathname } = useLocation()
  useFreshVersion(pathname)
  const { isLoading } = useAuth()
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const startedAt = useRef(Date.now())
  const previousPath = useRef(pathname)
  const initialBootFinished = useRef(false)

  useEffect(() => {
    if (isLoading) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const minimumDuration = (reducedMotion ? 1500 : BOOT_ANIMATION_DURATION) + BOOT_HOLD_AFTER_FILL
    const remaining = Math.max(0, minimumDuration - (Date.now() - startedAt.current))
    let removeTimer: number | undefined

    // Keep the HTML splash running from the very first paint; do not restart its animation
    // when React mounts. Reveal the application only after auth has restored its session.
    const finishInitialBoot = window.setTimeout(() => {
      const initialScreen = document.getElementById('initial-boot')
      if (initialScreen) {
        initialScreen.classList.add('boot-screen--leaving')
        removeTimer = window.setTimeout(() => {
          initialScreen.remove()
          initialBootFinished.current = true
        }, reducedMotion ? 0 : BOOT_FADE_DURATION)
      } else {
        initialBootFinished.current = true
      }
    }, remaining)

    return () => {
      window.clearTimeout(finishInitialBoot)
      if (removeTimer !== undefined) window.clearTimeout(removeTimer)
    }
  }, [isLoading])

  useEffect(() => {
    const previous = previousPath.current
    previousPath.current = pathname

    // The initial HTML splash already covers redirects while the first session is restored.
    if (!initialBootFinished.current) return

    const crossedAuthBoundary =
      (isAuthPath(previous) && isAppPath(pathname)) ||
      (isAppPath(previous) && isAuthPath(pathname))

    if (!crossedAuthBoundary) return

    startedAt.current = Date.now()
    setVisible(true)
    setLeaving(false)
  }, [pathname])

  useEffect(() => {
    if (isLoading || !visible) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const minimumDuration = (reducedMotion ? 1500 : BOOT_ANIMATION_DURATION) + BOOT_HOLD_AFTER_FILL
    const remaining = Math.max(0, minimumDuration - (Date.now() - startedAt.current))
    let fadeTimer: number | undefined

    const finishTimer = window.setTimeout(() => {
      setLeaving(true)
      fadeTimer = window.setTimeout(
        () => setVisible(false),
        reducedMotion ? 0 : BOOT_FADE_DURATION,
      )
    }, remaining)

    return () => {
      window.clearTimeout(finishTimer)
      if (fadeTimer !== undefined) window.clearTimeout(fadeTimer)
    }
  }, [isLoading, pathname, visible])

  return visible ? <BootScreen leaving={leaving} /> : null
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
      <AuthProvider>
      <AccessProvider>
        <Suspense fallback={<RouteLoading />}>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route index element={<LandingPage />} />

              <Route path="login" element={<AuthPage mode="login" />} />
              <Route path="signup" element={<AuthPage mode="signup" />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
            </Route>

            {/* Public pages stay reachable when signed in: users must always be able to read the legal texts. */}
            <Route element={<SiteLayout />}>
              <Route element={<RequireAuth />}>
                <Route path="pricing" element={<PricingPage />} />
                <Route path="pricing/customize" element={<CustomPlanPage />} />
              </Route>
              <Route path="features" element={<FeaturesPage />} />
              <Route path="about" element={<InfoPage {...aboutContent} />} />
              <Route path="terms" element={<TermsPage />} />
              <Route path="privacy" element={<PrivacyPage />} />
              <Route path="help/:articleId?" element={<HelpPage />} />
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
              <Route element={<RequirePlan />}>
              {/* One Corbel shell owns the Overview, subscriptions and calendar tabs. */}
              <Route index element={<CorbelPage />} />
              <Route path="settings" element={<CorbelPage />} />
              <Route path="price-tracker" element={<Navigate to="/app" replace />} />
              <Route path="subscriptions" element={<CorbelPage />} />
              <Route path="price-history" element={<Navigate to="/app" replace />} />
              <Route path="price-radar" element={<Navigate to="/app" replace />} />
              <Route path="calendar" element={<CorbelPage />} />
              <Route path="help/:articleId?" element={<CorbelPage />} />
              {/* Other product pages keep their existing app layout. */}
              <Route element={<AppLayout />}>
                <Route path="alternatives" element={<Navigate to="/app/subscriptions" replace />} />
                <Route path="savings" element={<SavingsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="import" element={<ImportPage />} />
                <Route path="bills" element={<BillsPage />} />
                <Route path="family" element={<FamilyPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="cancellation-assistant" element={<CancellationAssistantPage />} />
                <Route path="cancellation-check" element={<CancellationCheckPage />} />
                <Route path="usage" element={<UsagePage />} />
                <Route path="rotation" element={<RotationPage />} />
                <Route path="split" element={<SplitPage />} />
                <Route path="savings-report" element={<SavingsReportPage />} />
              </Route>
              </Route>
            </Route>

            <Route element={<SiteLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
        <BootController />
      </AccessProvider>
      </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  )
}
