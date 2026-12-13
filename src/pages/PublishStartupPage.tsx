import { ArrowUpRight, Rocket, Sparkles } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { StartupForm } from '@/components/startups/StartupForm'
import { PageSpinner } from '@/components/ui/Skeleton'
import { usePageTitle } from '@/hooks/usePageTitle'
import { useAuth } from '@/lib/auth-context'

export default function PublishStartupPage() {
  usePageTitle('Publish a startup')
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <PageSpinner />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login?next=/publish" replace />
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main className="container-page py-10 sm:py-14">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold">
            <Sparkles className="size-3.5" />
            Build in public
          </span>
          <h1 className="mt-4 text-[36px] font-semibold leading-[1.05] tracking-[-0.045em] sm:text-[48px]">
            Publish your startup
          </h1>
          <p className="mt-3 max-w-2xl text-[14px] leading-[1.8] text-muted">
            A great profile is more than a pitch. Share the problem, the progress, and the kind of
            help that would move you forward. You can save a draft and publish when you&rsquo;re
            ready.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted hover:text-ink"
            >
              <Rocket className="size-3.5" />
              Go to dashboard
            </Link>
            <span className="h-3 w-px bg-line" />
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted hover:text-ink"
            >
              See what others published
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <StartupForm mode="create" />
      </main>
      <SiteFooter ticker={false} />
    </div>
  )
}
