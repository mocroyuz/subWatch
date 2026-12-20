import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/layout/AppLayout'
import { GuestOnly, RequireAuth } from './components/layout/RouteGuards'
import { SiteLayout } from './components/layout/SiteLayout'
import { AuthProvider } from './context/AuthContext'
import { SubscriptionsProvider } from './context/SubscriptionsContext'
import { aboutContent, privacyContent, termsContent } from './data/content'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { SignupPage } from './pages/SignupPage'
import { AlternativesPage } from './pages/dashboard/AlternativesPage'
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage'
import { CalendarPage } from './pages/dashboard/CalendarPage'
import { DashboardPage } from './pages/dashboard/DashboardPage'
import { NotificationsPage } from './pages/dashboard/NotificationsPage'
import { PriceTrackerPage } from './pages/dashboard/PriceTrackerPage'
import { SavingsPage } from './pages/dashboard/SavingsPage'
import { SettingsPage } from './pages/dashboard/SettingsPage'
import { SubscriptionsPage } from './pages/dashboard/SubscriptionsPage'
import { InfoPage } from './pages/info/InfoPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SubscriptionsProvider>
          <Routes>
            <Route element={<SiteLayout />}>
              <Route index element={<LandingPage />} />
              <Route path="about" element={<InfoPage {...aboutContent} />} />
              <Route path="privacy" element={<InfoPage {...privacyContent} />} />
              <Route path="terms" element={<InfoPage {...termsContent} />} />
            </Route>

            <Route element={<GuestOnly />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="signup" element={<SignupPage />} />
            </Route>

            <Route path="app" element={<RequireAuth />}>
              <Route element={<AppLayout />}>
                <Route index element={<DashboardPage />} />
                <Route path="subscriptions" element={<SubscriptionsPage />} />
                <Route path="calendar" element={<CalendarPage />} />
                <Route path="price-tracker" element={<PriceTrackerPage />} />
                <Route path="alternatives" element={<AlternativesPage />} />
                <Route path="savings" element={<SavingsPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="notifications" element={<NotificationsPage />} />
                <Route path="settings" element={<SettingsPage />} />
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
