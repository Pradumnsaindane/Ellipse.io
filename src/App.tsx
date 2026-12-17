import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { Toaster } from 'sonner'
import { PageSpinner } from '@/components/ui/Skeleton'
import { AuthProvider } from '@/lib/auth'

const BlogPage = lazy(() => import('@/pages/BlogPage'))
const CopilotPage = lazy(() => import('@/pages/CopilotPage'))
const DashboardPage = lazy(() => import('@/pages/DashboardPage'))
const DomainsPage = lazy(() => import('@/pages/DomainsPage'))
const EditStartupPage = lazy(() => import('@/pages/EditStartupPage'))
const ExplorePage = lazy(() => import('@/pages/ExplorePage'))
const ForgotPasswordPage = lazy(() => import('@/pages/ForgotPasswordPage'))
const HomePage = lazy(() => import('@/pages/HomePage'))
const LoginPage = lazy(() => import('@/pages/LoginPage'))
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage'))
const PublishStartupPage = lazy(() => import('@/pages/PublishStartupPage'))
const ResetPasswordPage = lazy(() => import('@/pages/ResetPasswordPage'))
const SignupPage = lazy(() => import('@/pages/SignupPage'))
const StartupDetailPage = lazy(() => import('@/pages/StartupDetailPage'))
const VerifyEmailPage = lazy(() => import('@/pages/VerifyEmailPage'))

function ScrollManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (hash) {
      let id = hash.slice(1)
      try {
        id = decodeURIComponent(id)
      } catch {
        // A malformed fragment (for example `#%`) must not crash the app.
      }
      const frame = window.requestAnimationFrame(() => {
        const element = document.getElementById(id)
        if (element) element.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
      return () => window.cancelAnimationFrame(frame)
    }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return null
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollManager />
        <Suspense fallback={<PageSpinner />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/explore" element={<ExplorePage />} />
            <Route path="/copilot" element={<CopilotPage />} />
            <Route path="/domains" element={<DomainsPage />} />
            <Route path="/startups/:slug" element={<StartupDetailPage />} />
            <Route path="/startups/:slug/edit" element={<EditStartupPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/publish" element={<PublishStartupPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
        <Toaster
          position="top-center"
          closeButton
          toastOptions={{
            style: {
              borderRadius: '14px',
              border: '1px solid #e4e4e7',
              fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
            },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  )
}
