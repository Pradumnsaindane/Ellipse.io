import { ArrowLeft, ExternalLink } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { StartupForm } from '@/components/startups/StartupForm'
import { PageSpinner } from '@/components/ui/Skeleton'
import { usePageTitle } from '@/hooks/usePageTitle'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import type { StartupDetail } from '@/lib/types'

export default function EditStartupPage() {
  const { slug = '' } = useParams()
  const { user, loading: authLoading } = useAuth()
  const [startup, setStartup] = useState<StartupDetail | null>(null)
  const [isOwner, setIsOwner] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  usePageTitle(startup ? `Edit ${startup.name}` : 'Edit startup')

  useEffect(() => {
    if (!user) return
    let cancelled = false
    queueMicrotask(() => setLoading(true))
    api
      .getStartup(slug)
      .then((result) => {
        if (cancelled) return
        setStartup(result.startup)
        setIsOwner(result.isOwner)
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [slug, user])

  if (authLoading || (user && loading)) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <PageSpinner />
      </div>
    )
  }

  if (!user) {
    return <Navigate to={`/login?next=${encodeURIComponent(`/startups/${slug}/edit`)}`} replace />
  }

  if (error || !startup) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <div className="container-page py-24 text-center">
          <h1 className="text-2xl font-semibold">Startup not found</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <Link to="/dashboard" className="mt-5 inline-block text-sm font-semibold hover:underline">
            Back to dashboard
          </Link>
        </div>
      </div>
    )
  }

  if (!isOwner) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <div className="container-page py-24 text-center">
          <h1 className="text-2xl font-semibold">You don&rsquo;t have access to this startup</h1>
          <p className="mt-2 text-sm text-muted">
            Only the founding team can edit this profile.
          </p>
          <Link
            to={`/startups/${startup.slug}`}
            className="mt-5 inline-block text-sm font-semibold hover:underline"
          >
            View the profile
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main className="container-page py-10 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to={`/startups/${startup.slug}`}
              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink"
            >
              <ArrowLeft className="size-3.5" />
              Back to profile
            </Link>
            <h1 className="mt-3 text-[32px] font-semibold tracking-[-0.045em] sm:text-[42px]">
              Edit {startup.name}
            </h1>
            <p className="mt-1.5 text-[13px] text-muted">
              Keep your story, traction, and funding goal current.
            </p>
          </div>
          <Link
            to={`/startups/${startup.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2 text-[11px] font-semibold text-muted hover:text-ink"
          >
            View public profile
            <ExternalLink className="size-3.5" />
          </Link>
        </div>

        <StartupForm mode="edit" initial={startup} startupId={startup.id} funded={startup.funded} />
      </main>
      <SiteFooter ticker={false} />
    </div>
  )
}
