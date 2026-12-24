import { Suspense, useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { BootScreen } from './components/ui/BootScreen'
import { GuestOnly, RequireAuth, RequirePlan } from './components/layout/RouteGuards'
import { SiteLayout } from './components/layout/SiteLayout'
import { AuthProvider, useAuth } from './context/AuthContext'
import { AccessProvider } from './context/AccessContext'
import { LanguageProvider } from './context/LanguageContext'
import { aboutContent } from './data/content'
import { useFreshVersion } from './lib/freshVersion'
import { OPENED_AS_GUEST } from './lib/guest'
import { lazyPage } from './lib/lazyPage'
import { PageLoading } from './components/ui/PageLoading'
import { PageErrorBoundary } from './components/ui/PageErrorBoundary'

const CorbelDashboard = lazyPage(() => import('./components/CorbelDashboard'))

const LandingPage = lazyPage(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })))
const PricingPage = lazyPage(() => import('./pages/PricingPage').then((module) => ({ default: module.PricingPage })))
const CustomPlanPage = lazyPage(() => import('./pages/CustomPlanPage').then((module) => ({ default: module.CustomPlanPage })))
const FeaturesPage = lazyPage(() => import('./pages/FeaturesPage').then((module) => ({ default: module.FeaturesPage })))
const AuthPage = lazyPage(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })))
const ForgotPasswordPage = lazyPage(() => import('./pages/ForgotPasswordPage').then((module) => ({ default: module.ForgotPasswordPage })))
const ResetPasswordPage = lazyPage(() => import('./pages/ResetPasswordPage').then((module) => ({ default: module.ResetPasswordPage })))
const NotFoundPage = lazyPage(() => import('./pages/NotFoundPage').then((module) => ({ default: module.NotFoundPage })))
const AnalyticsPage = lazyPage(() => import('./pages/dashboard/AnalyticsPage').then((module) => ({ default: module.AnalyticsPage })))
const NotificationsPage = lazyPage(() => import('./pages/dashboard/NotificationsPage').then((module) => ({ default: module.NotificationsPage })))
const CancellationAssistantPage = lazyPage(() => import('./pages/dashboard/CancellationAssistantPage').then((module) => ({ default: module.CancellationAssistantPage })))
const SavingsPage = lazyPage(() => import('./pages/dashboard/SavingsPage').then((module) => ({ default: module.SavingsPage })))
const ImportPage = lazyPage(() => import('./pages/dashboard/ImportPage').then((module) => ({ default: module.ImportPage })))
const BillsPage = lazyPage(() => import('./pages/dashboard/BillsPage').then((module) => ({ default: module.BillsPage })))
const InfoPage = lazyPage(() => import('./pages/info/InfoPage').then((module) => ({ default: module.InfoPage })))
const HelpPage = lazyPage(() => import('./pages/help/HelpPage').then((module) => ({ default: module.HelpPage })))
const PrivacyPage = lazyPage(() => import('./pages/legal/PrivacyPage').then((module) => ({ default: module.PrivacyPage })))
const TermsPage = lazyPage(() => import('./pages/legal/TermsPage').then((module) => ({ default: module.TermsPage })))
const CancellationCheckPage = lazyPage(() => import('./pages/pro/CancellationCheckPage').then((module) => ({ default: module.CancellationCheckPage })))
const UsagePage = lazyPage(() => import('./pages/pro/UsagePage').then((module) => ({ default: module.UsagePage })))
const RotationPage = lazyPage(() => import('./pages/pro/RotationPage').then((module) => ({ default: module.RotationPage })))
const SavingsReportPage = lazyPage(() => import('./pages/pro/SavingsReportPage').then((module) => ({ default: module.SavingsReportPage })))
const LegalNoticePage = lazyPage(() => import('./pages/legal/LegalNoticePage').then((module) => ({ default: module.LegalNoticePage })))
const SalesTermsPage = lazyPage(() => import('./pages/legal/SalesTermsPage').then((module) => ({ default: module.SalesTermsPage })))
const PlanRequestPage = lazyPage(() => import('./pages/legal/PlanRequestPage').then((module) => ({ default: module.PlanRequestPage })))

// A visitor sees no splash: the landing page has to be there as soon as possible.
if (OPENED_AS_GUEST && window.location.pathname === '/') LandingPage.preload()

/** Fetched once the dashboard is idle: they open at once, even if a release or a cut happens meanwhile. */
const TOOL_PAGES = [ImportPage, BillsPage, AnalyticsPage, SavingsPage, SavingsReportPage, CancellationAssistantPage, CancellationCheckPage, UsagePage, RotationPage, NotificationsPage]

function CorbelPage() {
  useEffect(() => {
    const timer = window.setTimeout(() => TOOL_PAGES.forEach((page) => page.preload()), 4000)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <Suspense fallback={<PageLoading />}>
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

/** One boot layer covers reloads with a session, and the way into the app after signing in. Visitors never see it. */
function BootController() {
  const { pathname } = useLocation()
  useFreshVersion(pathname)
  const { isLoading } = useAuth()
  const [visible, setVisible] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const startedAt = useRef(Date.now())
  const previousPath = useRef(pathname)
  const initialBootFinished = useRef(OPENED_AS_GUEST)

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

    if (!isAuthPath(previous) || !isAppPath(pathname)) return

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
        <PageErrorBoundary>
        <Suspense fallback={<PageLoading />}>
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
              {/* One shell, with one sidebar, for every page. It draws the first five itself. */}
              <Route element={<CorbelPage />}>
              <Route index element={null} />
              <Route path="settings" element={null} />
              <Route path="subscriptions" element={null} />
              <Route path="calendar" element={null} />
              <Route path="help/:articleId?" element={null} />
              <Route path="price-tracker" element={<Navigate to="/app" replace />} />
              <Route path="price-history" element={<Navigate to="/app" replace />} />
              <Route path="price-radar" element={<Navigate to="/app" replace />} />
                <Route path="alternatives" element={<Navigate to="/app/subscriptions" replace />} />
                <Route path="savings" element={<SavingsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="import" element={<ImportPage />} />
                <Route path="bills" element={<BillsPage />} />
                {/* Removed pages: old links and invitations open the dashboard. */}
                <Route path="family" element={<Navigate to="/app" replace />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="cancellation-assistant" element={<CancellationAssistantPage />} />
                <Route path="cancellation-check" element={<CancellationCheckPage />} />
                <Route path="usage" element={<UsagePage />} />
                <Route path="rotation" element={<RotationPage />} />
                <Route path="split" element={<Navigate to="/app" replace />} />
                <Route path="savings-report" element={<SavingsReportPage />} />
              </Route>
              </Route>
            </Route>

            <Route element={<SiteLayout />}>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </Suspense>
        </PageErrorBoundary>
        <BootController />
      </AccessProvider>
      </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  )
}
