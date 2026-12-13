import {
  ArrowUpRight,
  DollarSign,
  HeartHandshake,
  Pencil,
  PlusCircle,
  Rocket,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { categoryGradient } from '@/lib/categoryGradient'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/lib/buttonStyles'
import { Modal } from '@/components/ui/Modal'
import { PageSpinner } from '@/components/ui/Skeleton'
import { Progress } from '@/components/ui/Progress'
import { usePageTitle } from '@/hooks/usePageTitle'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/cn'
import { formatMoney, timeAgo } from '@/lib/format'
import type { DashboardData, DashboardStartup } from '@/lib/types'

const TODAY_LABEL = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
}).format(new Date())

type Tab = 'overview' | 'startups' | 'help' | 'investments'

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'startups', label: 'My startups' },
  { id: 'help', label: 'Help requests' },
  { id: 'investments', label: 'Investments' },
]

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof DollarSign
  label: string
  value: string
  hint: string
}) {
  return (
    <div className="rounded-[20px] border border-line bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="grid size-9 place-items-center rounded-[11px] bg-panel">
          <Icon className="size-4" strokeWidth={1.8} />
        </span>
        <span className="text-[10px] font-medium text-subtle">{hint}</span>
      </div>
      <p className="mt-4 font-display text-[28px] font-semibold leading-none tracking-[-0.04em]">
        {value}
      </p>
      <p className="mt-1.5 text-[11px] text-muted">{label}</p>
    </div>
  )
}

function StartupRow({
  startup,
  onDelete,
}: {
  startup: DashboardStartup
  onDelete: (startup: DashboardStartup) => void
}) {
  return (
    <div className="flex flex-col gap-4 rounded-[20px] border border-line p-4 sm:flex-row sm:items-center">
      <div className="relative h-16 w-full shrink-0 overflow-hidden rounded-[13px] bg-zinc-900 sm:w-24">
        <div className={`absolute inset-0 bg-linear-to-br ${categoryGradient(startup.category)}`} />
        {startup.coverUrl ? (
          <img src={startup.coverUrl} alt="" className="absolute inset-0 size-full object-cover" />
        ) : null}
        <div className="absolute inset-0 bg-black/20" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/startups/${startup.slug}`} className="text-[14px] font-semibold hover:underline">
            {startup.name}
          </Link>
          <Badge variant={startup.status === 'published' ? 'green' : 'amber'} className="text-[9px]">
            {startup.status}
          </Badge>
          <Badge variant="panel" className="text-[9px]">
            {startup.stage}
          </Badge>
        </div>
        <p className="mt-1 line-clamp-1 text-[11px] text-muted">{startup.tagline}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-subtle">
          <span>{formatMoney(startup.funded, startup.currency)} raised</span>
          <span>{startup.progress}% of goal</span>
          <span>{startup.investorCount} backers</span>
          <span>{startup.helpCount} help offers</span>
        </div>
        <Progress value={startup.progress} className="mt-2.5 max-w-md" />
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <Link to={`/startups/${startup.slug}/edit`}>
          <Button variant="secondary" size="sm">
            <Pencil className="size-3.5" />
            Edit
          </Button>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="text-red-600 hover:bg-red-50"
          onClick={() => onDelete(startup)}
          aria-label={`Delete ${startup.name}`}
        >
          <Trash2 className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  usePageTitle('Dashboard')
  const { user, loading: authLoading } = useAuth()
  const navigate = useNavigate()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>('overview')
  const [deleting, setDeleting] = useState<DashboardStartup | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  const load = () => {
    api
      .dashboard()
      .then(setData)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!user) return
    load()
  }, [user])

  if (authLoading) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <PageSpinner />
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login?next=/dashboard" replace />
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setDeleteLoading(true)
    try {
      await api.deleteStartup(deleting.id)
      toast.success(`${deleting.name} deleted.`)
      setDeleting(null)
      setLoading(true)
      load()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete startup.')
    } finally {
      setDeleteLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <PageSpinner />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <div className="container-page py-24 text-center">
          <h1 className="text-2xl font-semibold">Dashboard unavailable</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <Button variant="secondary" className="mt-5" onClick={() => navigate('/')}>
            Back home
          </Button>
        </div>
      </div>
    )
  }

  if (!data) return null

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main className="container-page py-8 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
              {TODAY_LABEL}
            </p>
            <h1 className="mt-2 text-[32px] font-semibold tracking-[-0.04em] sm:text-[40px]">
              Welcome back, {user.name.split(' ')[0]}
            </h1>
            <p className="mt-1.5 text-[13px] text-muted">
              Here&rsquo;s what&rsquo;s happening across your corner of Ellipse.
            </p>
          </div>
          <Link to="/publish">
            <Button>
              <PlusCircle className="size-4" />
              Publish a startup
            </Button>
          </Link>
        </div>

        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={DollarSign}
            label="Total raised"
            value={formatMoney(data.stats.totalRaised)}
            hint="Across your startups"
          />
          <StatCard
            icon={Users}
            label="Unique backers"
            value={String(data.stats.totalBackers)}
            hint="Investor network"
          />
          <StatCard
            icon={Rocket}
            label="Active startups"
            value={String(data.stats.activeStartups)}
            hint="Published profiles"
          />
          <StatCard
            icon={HeartHandshake}
            label="Open help requests"
            value={String(data.stats.openHelp)}
            hint="Needs your reply"
          />
        </div>

        <div className="no-scrollbar mt-8 flex items-center gap-1 overflow-x-auto border-b border-line">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={cn(
                'relative shrink-0 px-4 py-3 text-[12px] font-semibold transition-colors',
                tab === item.id ? 'text-ink' : 'text-subtle hover:text-ink',
              )}
            >
              {item.label}
              {item.id === 'startups' && data.startups.length ? (
                <span className="ml-1.5 rounded-full bg-panel px-1.5 py-0.5 text-[9px]">
                  {data.startups.length}
                </span>
              ) : null}
              {item.id === 'help' && data.helpRequests.length ? (
                <span className="ml-1.5 rounded-full bg-panel px-1.5 py-0.5 text-[9px]">
                  {data.helpRequests.length}
                </span>
              ) : null}
              {tab === item.id ? (
                <span className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-ink" />
              ) : null}
            </button>
          ))}
        </div>

        <div className="mt-7">
          {tab === 'overview' ? (
            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
              <section>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Your startups</h2>
                  <button
                    type="button"
                    onClick={() => setTab('startups')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink"
                  >
                    View all <ArrowUpRight className="size-3" />
                  </button>
                </div>
                <div className="mt-3 space-y-3">
                  {data.startups.length ? (
                    data.startups.slice(0, 2).map((startup) => (
                      <StartupRow key={startup.id} startup={startup} onDelete={setDeleting} />
                    ))
                  ) : (
                    <div className="rounded-[20px] border border-dashed border-line p-8 text-center">
                      <p className="text-sm font-semibold">No startups yet</p>
                      <p className="mt-1 text-[12px] text-muted">
                        Publish your first startup to start meeting backers.
                      </p>
                      <Link to="/publish">
                        <Button size="sm" className="mt-4">
                          <PlusCircle className="size-3.5" /> Publish a startup
                        </Button>
                      </Link>
                    </div>
                  )}
                </div>

                <div className="mt-7 flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Funding received</h2>
                  <TrendingUp className="size-4 text-subtle" />
                </div>
                <div className="mt-3 rounded-[20px] border border-line">
                  {data.receivedFunding.length ? (
                    data.receivedFunding.slice(0, 5).map((funding, index) => (
                      <div
                        key={funding.id}
                        className={cn(
                          'flex items-center gap-3 p-4',
                          index !== 0 && 'border-t border-line',
                        )}
                      >
                        <Avatar name={funding.investorName} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[12px] font-semibold">{funding.investorName}</p>
                          <p className="truncate text-[10px] text-subtle">
                            {funding.startupName} · {timeAgo(funding.createdAt)}
                          </p>
                        </div>
                        <p className="text-[12px] font-semibold">{formatMoney(funding.amount)}</p>
                      </div>
                    ))
                  ) : (
                    <p className="p-5 text-[12px] text-subtle">No funding commitments yet.</p>
                  )}
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold">Help requests</h2>
                  <button
                    type="button"
                    onClick={() => setTab('help')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-ink"
                  >
                    View all <ArrowUpRight className="size-3" />
                  </button>
                </div>
                <div className="mt-3 space-y-3">
                  {data.helpRequests.length ? (
                    data.helpRequests.slice(0, 3).map((request) => (
                      <div key={request.id} className="rounded-[18px] border border-line p-4">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="panel" className="text-[9px] capitalize">
                            {request.kind}
                          </Badge>
                          <span className="text-[10px] text-subtle">
                            {timeAgo(request.createdAt)}
                          </span>
                        </div>
                        <p className="mt-2.5 line-clamp-2 text-[12px] leading-relaxed text-muted">
                          {request.message}
                        </p>
                        <div className="mt-3 flex items-center gap-2">
                          <Avatar name={request.requesterName} size="xs" />
                          <span className="text-[10px] font-medium">{request.requesterName}</span>
                          <a
                            href={`mailto:${request.contactEmail}`}
                            className="ml-auto text-[10px] font-semibold text-ink hover:underline"
                          >
                            Reply
                          </a>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-[18px] border border-dashed border-line p-6 text-center text-[12px] text-subtle">
                      No help requests yet.
                    </div>
                  )}
                </div>
              </section>
            </div>
          ) : null}

          {tab === 'startups' ? (
            <section>
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Manage your startups</h2>
                <Link to="/publish" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                  <PlusCircle className="size-3.5" /> Add startup
                </Link>
              </div>
              <div className="mt-4 space-y-3">
                {data.startups.length ? (
                  data.startups.map((startup) => (
                    <StartupRow key={startup.id} startup={startup} onDelete={setDeleting} />
                  ))
                ) : (
                  <div className="rounded-[20px] border border-dashed border-line p-12 text-center">
                    <Rocket className="mx-auto size-6 text-subtle" />
                    <p className="mt-3 text-sm font-semibold">Your first startup starts here</p>
                    <p className="mt-1 text-[12px] text-muted">
                      Add your business, share your story, and open it up for discovery.
                    </p>
                    <Link to="/publish">
                      <Button size="sm" className="mt-5">
                        Publish a startup
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {tab === 'help' ? (
            <section>
              <h2 className="text-lg font-semibold">Help requests</h2>
              <p className="mt-1 text-[12px] text-muted">
                People who offered mentorship, partnerships, intros, or expertise.
              </p>
              <div className="mt-4 space-y-3">
                {data.helpRequests.length ? (
                  data.helpRequests.map((request) => (
                    <div key={request.id} className="rounded-[20px] border border-line p-5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="panel" className="capitalize">
                          {request.kind}
                        </Badge>
                        <Link
                          to={`/startups/${request.startupSlug}`}
                          className="text-[10px] font-semibold text-muted hover:text-ink hover:underline"
                        >
                          {request.startupName}
                        </Link>
                        <span className="ml-auto text-[10px] text-subtle">
                          {timeAgo(request.createdAt)}
                        </span>
                      </div>
                      <p className="mt-3 text-[13px] leading-[1.75] text-muted">{request.message}</p>
                      <div className="mt-4 flex flex-wrap items-center gap-3">
                        <Avatar name={request.requesterName} size="sm" />
                        <div>
                          <p className="text-[12px] font-semibold">{request.requesterName}</p>
                          <p className="text-[10px] text-subtle">{request.contactEmail}</p>
                        </div>
                        <a
                          href={`mailto:${request.contactEmail}?subject=Re: ${request.startupName} help request`}
                          className={buttonStyles({ size: 'sm', className: 'ml-auto h-9' })}
                        >
                          Reply by email <ArrowUpRight className="size-3.5" />
                        </a>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[20px] border border-dashed border-line p-12 text-center">
                    <HeartHandshake className="mx-auto size-6 text-subtle" />
                    <p className="mt-3 text-sm font-semibold">No requests yet</p>
                    <p className="mt-1 text-[12px] text-muted">
                      Publish your profile to start receiving help offers.
                    </p>
                  </div>
                )}
              </div>
            </section>
          ) : null}

          {tab === 'investments' ? (
            <section>
              <h2 className="text-lg font-semibold">Your commitments</h2>
              <p className="mt-1 text-[12px] text-muted">
                Startups you&rsquo;ve backed across the Ellipse network.
              </p>
              <div className="mt-4 space-y-3">
                {data.investments.length ? (
                  data.investments.map((investment) => (
                    <div
                      key={investment.id}
                      className="flex flex-wrap items-center gap-3 rounded-[18px] border border-line p-4"
                    >
                      <span className="grid size-10 place-items-center rounded-[12px] bg-panel font-display text-sm font-bold">
                        {investment.startupName.slice(0, 1)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/startups/${investment.startupSlug}`}
                          className="text-[13px] font-semibold hover:underline"
                        >
                          {investment.startupName}
                        </Link>
                        <p className="text-[10px] text-subtle">
                          Committed {timeAgo(investment.createdAt)}
                        </p>
                      </div>
                      <p className="text-[13px] font-semibold">{formatMoney(investment.amount)}</p>
                    </div>
                  ))
                ) : (
                  <div className="rounded-[20px] border border-dashed border-line p-12 text-center">
                    <DollarSign className="mx-auto size-6 text-subtle" />
                    <p className="mt-3 text-sm font-semibold">You haven&rsquo;t backed a startup yet</p>
                    <p className="mt-1 text-[12px] text-muted">
                      Explore the network and support a team you believe in.
                    </p>
                    <Link to="/explore">
                      <Button size="sm" variant="secondary" className="mt-5">
                        Explore startups <ArrowUpRight className="size-3.5" />
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <SiteFooter ticker={false} />

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'startup'}?`}
        description="This permanently removes the startup, its funding history, and help requests. This cannot be undone."
        size="sm"
      >
        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeleting(null)}>
            Cancel
          </Button>
          <Button variant="danger" loading={deleteLoading} onClick={confirmDelete}>
            <Trash2 className="size-4" />
            Delete startup
          </Button>
        </div>
      </Modal>
    </div>
  )
}
