import {
  ArrowUpRight,
  BarChart3,
  CalendarRange,
  DollarSign,
  HeartHandshake,
  Pencil,
  PlusCircle,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import {
  ActivityBarChart,
  AllocationDonut,
  ChartEmpty,
  FundingLineChart,
  RangeTabs,
  Sparkline,
} from '@/components/dashboard/Charts'
import { categoryGradient } from '@/lib/categoryGradient'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/lib/buttonStyles'
import { Modal } from '@/components/ui/Modal'
import { PageSpinner, Skeleton } from '@/components/ui/Skeleton'
import { Progress } from '@/components/ui/Progress'
import { usePageTitle } from '@/hooks/usePageTitle'
import { api } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/cn'
import { formatCompactMoney, formatMoney, timeAgo } from '@/lib/format'
import {
  buildFundingAllocation,
  buildFundingSeries,
  buildHelpMix,
  buildStartupPerformance,
  filterHelpRequests,
  RANGE_OPTIONS,
  type DateRange,
} from '@/lib/chart-data'
import { parsePlanId, PLANS, useWorkspacePlan } from '@/lib/plans'
import type { DashboardData, DashboardStartup } from '@/lib/types'

const TODAY_LABEL = new Intl.DateTimeFormat('en-US', {
  weekday: 'long',
  month: 'long',
  day: 'numeric',
}).format(new Date())

type Tab = 'overview' | 'analytics' | 'startups' | 'help' | 'investments' | 'billing'

const tabs: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'startups', label: 'My startups' },
  { id: 'help', label: 'Help requests' },
  { id: 'investments', label: 'Investments' },
  { id: 'billing', label: 'Billing' },
]

function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  spark,
  footnote,
}: {
  icon: typeof DollarSign
  label: string
  value: string
  hint: string
  spark?: number[]
  footnote?: string
}) {
  return (
    <div className="flex flex-col rounded-[20px] border border-line bg-white p-5">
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
      {spark && spark.length > 1 ? (
        <div className="mt-3 text-brand/60">
          <Sparkline values={spark} />
        </div>
      ) : null}
      {footnote ? <p className="mt-auto pt-2 text-[9px] text-subtle">{footnote}</p> : null}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="container-page py-8 sm:py-10">
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-2.5 w-36" />
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-3 w-80" />
        </div>
        <Skeleton className="hidden h-10 w-40 rounded-full sm:block" />
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="rounded-[20px] border border-line bg-white p-5">
            <Skeleton className="size-9 rounded-[11px]" />
            <Skeleton className="mt-4 h-7 w-24" />
            <Skeleton className="mt-2 h-2.5 w-32" />
            <Skeleton className="mt-4 h-6 w-full" />
          </div>
        ))}
      </div>
      <div className="mt-8 flex gap-3 border-b border-line pb-3">
        {Array.from({ length: 5 }).map((_, index) => (
          <Skeleton key={index} className="h-5 w-20" />
        ))}
      </div>
      <div className="mt-7 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Skeleton className="h-[300px] rounded-[20px]" />
        <Skeleton className="h-[300px] rounded-[20px]" />
      </div>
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
  const { user, loading: authLoading, demoMode } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const initialTab = params.get('tab')
  const initialPlan = parsePlanId(params.get('plan'))
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>(
    initialTab === 'analytics' ||
      initialTab === 'startups' ||
      initialTab === 'help' ||
      initialTab === 'investments' ||
      initialTab === 'billing'
      ? initialTab
      : 'overview',
  )
  const [range, setRange] = useState<DateRange>('90d')
  const [chartMode, setChartMode] = useState<'cumulative' | 'period'>('cumulative')
  const [deleting, setDeleting] = useState<DashboardStartup | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const workspacePlan = useWorkspacePlan(user?.id)
  const selectWorkspacePlan = workspacePlan.selectPlan

  const load = () => {
    setError(null)
    api
      .dashboard()
      .then(setData)
      .catch((err: Error) => setError(err.message))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    if (!user) return
    queueMicrotask(load)
  }, [user])

  useEffect(() => {
    const nextTab = params.get('tab')
    if (
      nextTab === 'analytics' ||
      nextTab === 'startups' ||
      nextTab === 'help' ||
      nextTab === 'investments' ||
      nextTab === 'billing'
    ) {
      queueMicrotask(() => setTab(nextTab))
    } else if (!nextTab) {
      queueMicrotask(() => setTab('overview'))
    }
  }, [params])

  useEffect(() => {
    if (!user || !initialPlan) return
    selectWorkspacePlan(initialPlan)
  }, [initialPlan, user, selectWorkspacePlan])

  const analytics = useMemo(() => {
    if (!data) return null
    const funding = buildFundingSeries(data.receivedFunding, range)
    const allTime = buildFundingSeries(data.receivedFunding, 'all')
    return {
      funding,
      allocation: buildFundingAllocation(data.receivedFunding),
      portfolio: buildFundingAllocation(data.investments),
      helpMix: buildHelpMix(filterHelpRequests(data.helpRequests, range)),
      performance: buildStartupPerformance(data.startups),
      spark: allTime.points.map((point) => point.value),
      rangeLabel:
        RANGE_OPTIONS.find((option) => option.id === range)?.label.toLowerCase() ?? 'period',
    }
  }, [data, range])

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
        <DashboardSkeleton />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <div className="container-page py-24 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-panel">
            <RefreshCw className="size-5 text-subtle" />
          </span>
          <h1 className="mt-4 text-2xl font-semibold">Dashboard unavailable</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <div className="mt-5 flex justify-center gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setLoading(true)
                load()
              }}
            >
              <RefreshCw className="size-4" /> Try again
            </Button>
            <Button variant="ghost" onClick={() => navigate('/')}>
              Back home
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!data) return null
  if (!analytics) return null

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
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[9px] font-semibold text-muted">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                {demoMode ? 'Demo workspace · seeded records' : 'Live workspace data'}
              </span>
              <span className="text-[9px] text-subtle">
                Charts are derived from your workspace records in real time.
              </span>
            </div>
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
            spark={analytics?.spark}
            footnote="Cumulative commitments, all time"
          />
          <StatCard
            icon={Users}
            label="Unique backers"
            value={String(data.stats.totalBackers)}
            hint="Investor network"
            footnote="Distinct investors in your rounds"
          />
          <StatCard
            icon={Rocket}
            label="Active startups"
            value={String(data.stats.activeStartups)}
            hint="Published profiles"
            footnote="Drafts stay private until published"
          />
          <StatCard
            icon={HeartHandshake}
            label="Open help requests"
            value={String(data.stats.openHelp)}
            hint="Needs your reply"
            footnote="Mentorship, intros, and expertise"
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
            <div className="space-y-7">
              <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
                <div className="rounded-[20px] border border-line bg-white p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 place-items-center rounded-[8px] bg-panel">
                          <TrendingUp className="size-3.5" strokeWidth={1.8} />
                        </span>
                        <h2 className="text-[13px] font-semibold">Funding momentum</h2>
                      </div>
                      <p className="mt-2 text-[10px] text-subtle">
                        {formatMoney(analytics.funding.inRange)} committed in the last{' '}
                        {analytics.rangeLabel} · {analytics.funding.count}{' '}
                        {analytics.funding.count === 1 ? 'commitment' : 'commitments'}
                      </p>
                    </div>
                    <RangeTabs
                      value={range}
                      onChange={(next) => setRange(next as DateRange)}
                      options={RANGE_OPTIONS}
                    />
                  </div>
                  <div className="mt-3">
                    {analytics.funding.points.length ? (
                      <FundingLineChart
                        points={analytics.funding.points}
                        formatValue={(value) => formatMoney(value)}
                        formatAxis={(value) => formatCompactMoney(value)}
                        legend="Cumulative raised"
                        ariaLabel="Cumulative funding over time"
                      />
                    ) : (
                      <ChartEmpty
                        title="No funding commitments yet"
                        description="When a backer commits to one of your startups, the momentum curve appears here."
                        action={
                          <Link to="/publish">
                            <Button size="sm" variant="secondary">
                              <PlusCircle className="size-3.5" /> Publish a startup
                            </Button>
                          </Link>
                        }
                      />
                    )}
                  </div>
                </div>

                <div className="rounded-[20px] border border-line bg-white p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[13px] font-semibold">Funding by startup</h2>
                      <p className="mt-1 text-[10px] text-subtle">
                        Share of your total commitments
                      </p>
                    </div>
                    <BarChart3 className="size-4 text-subtle" />
                  </div>
                  <div className="mt-4">
                    {analytics.allocation.length ? (
                      <AllocationDonut
                        data={analytics.allocation}
                        formatValue={(value) => formatMoney(value)}
                        ariaLabel="Funding allocation by startup"
                      />
                    ) : (
                      <ChartEmpty
                        title="Nothing to allocate yet"
                        description="Funding records grouped by startup will appear here as backers commit."
                      />
                    )}
                  </div>
                </div>
              </div>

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
            </div>
          ) : null}

          {tab === 'analytics' ? (
            <section className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold">Workspace analytics</h2>
                  <p className="mt-1 text-[12px] text-muted">
                    Funding, help, and portfolio signals calculated from your records.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <RangeTabs
                    value={range}
                    onChange={(next) => setRange(next as DateRange)}
                    options={RANGE_OPTIONS}
                  />
                </div>
              </div>

              <div className="rounded-[20px] border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="grid size-7 place-items-center rounded-[8px] bg-panel">
                        <CalendarRange className="size-3.5" strokeWidth={1.8} />
                      </span>
                      <h3 className="text-[13px] font-semibold">Funding momentum</h3>
                      <div
                        role="group"
                        aria-label="Funding chart style"
                        className="ml-1 inline-flex items-center gap-0.5 rounded-full border border-line bg-white p-0.5"
                      >
                        {[
                          { id: 'cumulative' as const, label: 'Cumulative' },
                          { id: 'period' as const, label: 'Per period' },
                        ].map((mode) => (
                          <button
                            key={mode.id}
                            type="button"
                            aria-pressed={chartMode === mode.id}
                            onClick={() => setChartMode(mode.id)}
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[9px] font-semibold transition-colors',
                              chartMode === mode.id
                                ? 'bg-ink text-white'
                                : 'text-subtle hover:text-ink',
                            )}
                          >
                            {mode.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] text-subtle">
                      {formatMoney(analytics.funding.inRange)} committed in the last{' '}
                      {analytics.rangeLabel} · {analytics.funding.count}{' '}
                      {analytics.funding.count === 1 ? 'commitment' : 'commitments'}
                    </p>
                  </div>
                  <p className="font-display text-[22px] font-semibold leading-none tracking-[-0.04em]">
                    {formatMoney(analytics.funding.total)}
                    <span className="ml-1 text-[9px] font-medium tracking-normal text-subtle">
                      total raised
                    </span>
                  </p>
                </div>
                <div className="mt-4">
                  {analytics.funding.points.length ? (
                    chartMode === 'cumulative' ? (
                      <FundingLineChart
                        points={analytics.funding.points}
                        formatValue={(value) => formatMoney(value)}
                        formatAxis={(value) => formatCompactMoney(value)}
                        legend="Cumulative raised"
                        ariaLabel="Cumulative funding over time"
                      />
                    ) : analytics.funding.points.some((point) => point.amount > 0) ? (
                      <ActivityBarChart
                        data={analytics.funding.points.map((point) => ({
                          label: point.label,
                          value: point.amount,
                        }))}
                        formatValue={(value) => formatMoney(value)}
                        ariaLabel="New funding commitments per period"
                      />
                    ) : (
                      <ChartEmpty
                        title="No new commitments in this range"
                        description="The curve stays flat until a new commitment lands. Widen the range to see earlier activity."
                        action={
                          <Button size="sm" variant="secondary" onClick={() => setRange('all')}>
                            View all time
                          </Button>
                        }
                      />
                    )
                  ) : (
                    <ChartEmpty
                      title="No funding commitments yet"
                      description="Commitments recorded against your startups will build this curve."
                      action={
                        <Link to="/publish">
                          <Button size="sm" variant="secondary">
                            <PlusCircle className="size-3.5" /> Publish a startup
                          </Button>
                        </Link>
                      }
                    />
                  )}
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-[20px] border border-line bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[13px] font-semibold">Help requests by type</h3>
                      <p className="mt-1 text-[10px] text-subtle">
                        Selected range · based on the latest {data.helpRequests.length} requests
                      </p>
                    </div>
                    <span className="rounded-full bg-panel px-2 py-1 text-[9px] font-semibold text-muted">
                      {data.stats.openHelp} open
                    </span>
                  </div>
                  <div className="mt-4">
                    {analytics.helpMix.length ? (
                      <ActivityBarChart
                        data={analytics.helpMix}
                        orientation="horizontal"
                        ariaLabel="Help requests grouped by type"
                      />
                    ) : (
                      <ChartEmpty
                        title="No help requests in this range"
                        description="When operators offer mentorship, intros, or expertise, the mix appears here."
                        action={
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setRange('all')}
                          >
                            View all time
                          </Button>
                        }
                      />
                    )}
                  </div>
                </div>

                <div className="rounded-[20px] border border-line bg-white p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[13px] font-semibold">Startup performance</h3>
                      <p className="mt-1 text-[10px] text-subtle">
                        Current snapshot · funding progress and ecosystem activity
                      </p>
                    </div>
                    <BarChart3 className="size-4 text-subtle" />
                  </div>
                  <div className="mt-4">
                    {analytics.performance.length ? (
                      <div className="divide-y divide-line">
                        {analytics.performance.map((startup) => (
                          <div key={startup.id} className="py-3 first:pt-0 last:pb-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <Link
                                to={`/startups/${startup.slug}`}
                                className="text-[12px] font-semibold hover:underline"
                              >
                                {startup.name}
                              </Link>
                              <Badge variant="panel" className="text-[8px]">
                                {startup.stage}
                              </Badge>
                              <span className="ml-auto text-[11px] font-semibold tabular-nums">
                                {formatMoney(startup.funded, startup.currency)}
                                <span className="ml-1 text-[9px] font-medium text-subtle">
                                  of {formatMoney(startup.goal, startup.currency)}
                                </span>
                              </span>
                            </div>
                            <div className="mt-2 flex items-center gap-3">
                              <Progress value={startup.progress} className="flex-1" />
                              <span className="w-8 text-right text-[9px] font-semibold tabular-nums text-muted">
                                {startup.progress}%
                              </span>
                            </div>
                            <div className="mt-1.5 flex items-center gap-3 text-[9px] text-subtle">
                              <span>{startup.backers} backers</span>
                              <span>{startup.help} help offers</span>
                              <span className="capitalize">{startup.status}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <ChartEmpty
                        title="No startups to compare"
                        description="Publish a startup to see funding progress and ecosystem activity here."
                        action={
                          <Link to="/publish">
                            <Button size="sm" variant="secondary">
                              <PlusCircle className="size-3.5" /> Publish a startup
                            </Button>
                          </Link>
                        }
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="grid items-start gap-4 lg:grid-cols-2">
                <div className="rounded-[20px] border border-line bg-white p-5">
                  <h3 className="text-[13px] font-semibold">Funding by startup</h3>
                  <p className="mt-1 text-[10px] text-subtle">
                    Share of commitments received across your profiles
                  </p>
                  <div className="mt-4">
                    {analytics.allocation.length ? (
                      <AllocationDonut
                        data={analytics.allocation}
                        formatValue={(value) => formatMoney(value)}
                        ariaLabel="Funding allocation by startup"
                      />
                    ) : (
                      <ChartEmpty
                        title="Nothing to allocate yet"
                        description="Funding records grouped by startup will appear here."
                      />
                    )}
                  </div>
                </div>

                <div className="rounded-[20px] border border-line bg-white p-5">
                  <h3 className="text-[13px] font-semibold">Your investment portfolio</h3>
                  <p className="mt-1 text-[10px] text-subtle">
                    Commitments you have made across the ecosystem
                  </p>
                  <div className="mt-4">
                    {analytics.portfolio.length ? (
                      <AllocationDonut
                        data={analytics.portfolio}
                        formatValue={(value) => formatMoney(value)}
                        centerLabel="Committed"
                        ariaLabel="Your investment allocation by startup"
                      />
                    ) : (
                      <ChartEmpty
                        title="You haven't backed a startup yet"
                        description="Commitments you make to other teams will be grouped here."
                        action={
                          <Link to="/explore">
                            <Button size="sm" variant="secondary">
                              Explore startups <ArrowUpRight className="size-3.5" />
                            </Button>
                          </Link>
                        }
                      />
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2.5 rounded-[14px] border border-line bg-panel/40 px-4 py-3">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-brand" />
                <p className="text-[10px] leading-relaxed text-muted">
                  Every chart is calculated in your browser from the latest workspace records
                  returned by the API. No projected, sample, or demo values are added. When a
                  dataset is empty, an empty state appears instead of synthetic data.
                </p>
              </div>
            </section>
          ) : null}

          {tab === 'billing' ? (
            <section>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">Workspace plan</h2>
                  <p className="mt-1 text-[12px] text-muted">
                    Set the workspace preference you want this account to use.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel/60 px-3 py-1.5 text-[9px] font-semibold text-muted">
                  <ShieldCheck className="size-3.5 text-brand" />
                  No card or charge required
                </span>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {PLANS.map((plan) => {
                  const selected = workspacePlan.planId === plan.id
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => workspacePlan.selectPlan(plan.id)}
                      className={cn(
                        'relative flex min-h-[220px] flex-col rounded-[22px] border p-5 text-left transition-all',
                        selected
                          ? 'border-ink bg-ink text-white shadow-[0_24px_60px_-38px_rgba(9,9,11,0.65)]'
                          : 'border-line bg-white text-ink hover:-translate-y-0.5 hover:border-zinc-300',
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className={cn('text-[15px] font-semibold', selected && 'text-white')}>
                            {plan.name}
                          </p>
                          <p className={cn('mt-1 text-[10px]', selected ? 'text-white/65' : 'text-subtle')}>
                            {plan.badge}
                          </p>
                        </div>
                        {selected ? (
                          <span className="rounded-full bg-white px-2.5 py-1 text-[9px] font-semibold text-ink">
                            Selected
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-5 font-display text-[38px] font-semibold leading-none tracking-[-0.05em]">
                        ${plan.annualPrice}
                        <span className={cn('ml-1 text-[10px] font-medium tracking-normal', selected ? 'text-white/60' : 'text-subtle')}>
                          /year
                        </span>
                      </p>
                      <p className={cn('mt-2 text-[10px]', selected ? 'text-white/65' : 'text-muted')}>
                        {plan.description}
                      </p>
                      <ul className="mt-5 space-y-2">
                        {plan.features.slice(0, 4).map((feature) => (
                          <li key={feature} className="flex items-start gap-2 text-[10.5px]">
                            <ShieldCheck className={cn('mt-0.5 size-3.5 shrink-0', selected ? 'text-emerald-300' : 'text-brand')} />
                            <span className={selected ? 'text-white/75' : 'text-muted'}>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  )
                })}
              </div>

              <div className="mt-4 flex flex-col gap-3 rounded-[18px] border border-line bg-panel/40 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[12px] font-semibold">Current preference: {workspacePlan.plan.name}</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-muted">
                    Plan selection is stored locally for this workspace. Online subscription checkout,
                    entitlement enforcement, and recurring billing are not connected.
                  </p>
                </div>
                <Link
                  to="/#pricing"
                  className={buttonStyles({ variant: 'secondary', size: 'sm', className: 'shrink-0' })}
                >
                  Compare plans <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </section>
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
