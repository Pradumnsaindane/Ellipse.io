import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Globe2,
  HeartHandshake,
  MapPin,
  Share2,
  Sparkles,
  Users,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { StartupCard } from '@/components/startups/StartupCard'
import { categoryGradient } from '@/lib/categoryGradient'
import { Avatar } from '@/components/ui/Avatar'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Input'
import { Modal } from '@/components/ui/Modal'
import { PageSpinner } from '@/components/ui/Skeleton'
import { Progress } from '@/components/ui/Progress'
import { TurnstileWidget, turnstileEnabled } from '@/components/ui/Turnstile'
import { usePageTitle } from '@/hooks/usePageTitle'
import { api, createIdempotencyKey } from '@/lib/api'
import { useAuth } from '@/lib/auth-context'
import { formatMoney, timeAgo, titleCase } from '@/lib/format'
import type { StartupDetail, StartupSummary } from '@/lib/types'

const helpKinds = [
  { value: 'mentorship', label: 'Mentorship' },
  { value: 'partnership', label: 'Partnership' },
  { value: 'hiring', label: 'Hiring & talent' },
  { value: 'customers', label: 'Customer introductions' },
  { value: 'other', label: 'Something else' },
]

export default function StartupDetailPage() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user, loading: authLoading } = useAuth()
  const [startup, setStartup] = useState<StartupDetail | null>(null)
  const [related, setRelated] = useState<StartupSummary[]>([])
  const [isOwner, setIsOwner] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [fundOpen, setFundOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [amount, setAmount] = useState('1000')
  const [fundMessage, setFundMessage] = useState('')
  const [helpKind, setHelpKind] = useState('mentorship')
  const [helpMessage, setHelpMessage] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [fundCaptchaToken, setFundCaptchaToken] = useState<string | null>(null)
  const [fundCaptchaKey, setFundCaptchaKey] = useState(0)
  const [helpCaptchaToken, setHelpCaptchaToken] = useState<string | null>(null)
  const [helpCaptchaKey, setHelpCaptchaKey] = useState(0)
  const [fundIdempotencyKey, setFundIdempotencyKey] = useState('')
  const [helpIdempotencyKey, setHelpIdempotencyKey] = useState('')

  const resetFundCaptcha = () => {
    setFundCaptchaToken(null)
    setFundCaptchaKey((value) => value + 1)
  }

  const resetHelpCaptcha = () => {
    setHelpCaptchaToken(null)
    setHelpCaptchaKey((value) => value + 1)
  }

  usePageTitle(startup?.name ?? 'Startup')

  useEffect(() => {
    let cancelled = false
    queueMicrotask(() => {
      setLoading(true)
      setError(null)
    })
    api
      .getStartup(slug)
      .then((result) => {
        if (cancelled) return
        setStartup(result.startup)
        setIsOwner(result.isOwner)
        setContactEmail(user?.email ?? '')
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
  }, [slug, user?.email])

  const reduced = useReducedMotion()
  const startupId = startup?.id
  const startupCategory = startup?.category

  useEffect(() => {
    if (!startupId || !startupCategory) return
    let cancelled = false
    api
      .listStartups({ category: startupCategory, sort: 'trending', limit: 4 })
      .then(async (result) => {
        if (cancelled) return
        let items = result.items.filter((item) => item.id !== startupId).slice(0, 3)
        if (items.length < 3) {
          const fallback = await api.listStartups({ sort: 'trending', limit: 8 })
          if (cancelled) return
          const seen = new Set(items.map((item) => item.id))
          items = [
            ...items,
            ...fallback.items.filter((item) => item.id !== startupId && !seen.has(item.id)),
          ].slice(0, 3)
        }
        setRelated(items)
      })
      .catch(() => {
        // Related discovery is additive; a failure here should not disturb the page.
      })
    return () => {
      cancelled = true
    }
  }, [startupId, startupCategory])

  // Returning from Stripe hosted checkout. The URL alone proves nothing —
  // the funding total updates once Stripe's signed webhook settles — so the
  // copy says "confirming", and the param is scrubbed from the address bar.
  useEffect(() => {
    const params = new URLSearchParams(location.search)
    const payment = params.get('payment')
    if (!payment) return
    if (payment === 'success') {
      toast.info('Payment received — confirming with Stripe.', {
        description: 'This page updates once Stripe confirms your funding.',
      })
    } else if (payment === 'cancelled') {
      toast.info('Checkout cancelled.', {
        description: 'No charge was made. You can try again whenever you are ready.',
      })
    }
    params.delete('payment')
    const query = params.toString()
    navigate(`${location.pathname}${query ? `?${query}` : ''}`, { replace: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const requireUser = (): boolean => {
    if (authLoading) {
      toast.info('Checking your session. Try again in a moment.')
      return false
    }
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname)}`)
      return false
    }
    return true
  }

  const openFund = () => {
    if (!requireUser()) return
    resetFundCaptcha()
    setFundIdempotencyKey(createIdempotencyKey())
    setFundOpen(true)
  }

  const openHelp = () => {
    if (!requireUser()) return
    resetHelpCaptcha()
    setHelpIdempotencyKey(createIdempotencyKey())
    setContactEmail(user?.email ?? '')
    setHelpOpen(true)
  }

  const handleFund = async (event: FormEvent) => {
    event.preventDefault()
    if (!startup) return
    setSubmitting(true)
    try {
      const result = await api.fundStartup(
        startup.id,
        Number(amount),
        fundMessage,
        fundCaptchaToken ?? undefined,
        fundIdempotencyKey,
      )
      if (result.checkoutUrl) {
        // Stripe hosted checkout: the browser leaves the app and the pledge
        // settles only when Stripe's signed webhook arrives.
        window.location.href = result.checkoutUrl
        return
      }
      if (result.funded === undefined || result.fundingGoal === undefined || result.progress === undefined) {
        throw new Error('Unexpected response from the server.')
      }
      const funded = result.funded
      const fundingGoal = result.fundingGoal
      const progress = result.progress
      setStartup((current) =>
        current
          ? {
              ...current,
              funded,
              fundingGoal,
              progress,
              investorCount: current.investorCount + 1,
              recentInvestors: user
                ? [
                    {
                      id: result.pledge.id,
                      name: user.name,
                      avatarUrl: user.avatarUrl,
                      amount: result.pledge.amount,
                      message: fundMessage || null,
                      createdAt: result.pledge.createdAt,
                    },
                    ...current.recentInvestors,
                  ].slice(0, 6)
                : current.recentInvestors,
            }
          : current,
      )
      setFundOpen(false)
      setFundMessage('')
      resetFundCaptcha()
      toast.success('Your commitment was recorded.', {
        description: `${formatMoney(result.pledge.amount)} committed to ${startup.name}.`,
      })
    } catch (err) {
      resetFundCaptcha()
      toast.error(err instanceof Error ? err.message : 'Could not record your commitment.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleHelp = async (event: FormEvent) => {
    event.preventDefault()
    if (!startup) return
    setSubmitting(true)
    try {
      await api.requestHelp(
        startup.id,
        {
          kind: helpKind,
          message: helpMessage,
          contactEmail,
          turnstileToken: helpCaptchaToken ?? undefined,
        },
        helpIdempotencyKey,
      )
      setHelpOpen(false)
      setHelpMessage('')
      resetHelpCaptcha()
      setStartup((current) =>
        current ? { ...current, helpCount: current.helpCount + 1 } : current,
      )
      toast.success('Help request sent.', {
        description: 'The founder can now review your offer and get in touch.',
      })
    } catch (err) {
      resetHelpCaptcha()
      toast.error(err instanceof Error ? err.message : 'Could not send your request.')
    } finally {
      setSubmitting(false)
    }
  }

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Link copied.')
    } catch {
      toast.error('Could not copy the link.')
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

  if (error || !startup) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader variant="app" />
        <div className="container-page py-24 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-panel">
            <Sparkles className="size-5 text-subtle" />
          </span>
          <h1 className="mt-5 text-3xl font-semibold">Startup not found</h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-muted">
            {error ?? 'This startup may have been unpublished or the link is incorrect.'}
          </p>
          <Link to="/explore" className="mt-6 inline-block">
            <Button variant="secondary">Back to explore</Button>
          </Link>
        </div>
      </div>
    )
  }

  const details = [
    { label: 'Problem', value: startup.problem },
    { label: 'Solution', value: startup.solution },
    { label: 'Market', value: startup.market },
    { label: 'Business model', value: startup.businessModel },
    { label: 'Traction', value: startup.traction },
  ].filter((item) => Boolean(item.value))

  const facts = [
    startup.foundedYear ? { icon: CalendarDays, label: `Founded ${startup.foundedYear}` } : null,
    startup.teamSize ? { icon: Users, label: `${startup.teamSize} people` } : null,
    startup.location ? { icon: MapPin, label: startup.location } : null,
    startup.website ? { icon: Globe2, label: 'Website', href: startup.website } : null,
    startup.pitchDeckUrl ? { icon: ExternalLink, label: 'Pitch deck', href: startup.pitchDeckUrl } : null,
  ].filter(Boolean) as Array<{ icon: typeof Users; label: string; href?: string }>

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main className="container-page pb-32 pt-6 sm:pt-8 lg:pb-20">
        <div className="flex items-center justify-between gap-4">
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft className="size-3.5" />
            All startups
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={share}>
              <Share2 className="size-3.5" />
              Share
            </Button>
            {isOwner ? (
              <Link to={`/startups/${startup.slug}/edit`}>
                <Button variant="secondary" size="sm">
                  Manage startup
                </Button>
              </Link>
            ) : null}
          </div>
        </div>

        <section className="relative mt-4 overflow-hidden rounded-[26px] bg-zinc-900">
          <div className={`absolute inset-0 bg-linear-to-br ${categoryGradient(startup.category)}`} />
          {!startup.coverUrl ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 top-1/2 -translate-y-1/2 select-none font-display text-[240px] font-bold leading-none tracking-[-0.08em] text-white/[0.08]"
            >
              {startup.name.slice(0, 1)}
            </span>
          ) : null}
          {startup.coverUrl ? (
            <img
              src={startup.coverUrl}
              alt={`${startup.name} cover`}
              className="absolute inset-0 size-full object-cover"
            />
          ) : null}
          <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/35 to-black/10" />
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex min-h-[330px] flex-col justify-end p-6 sm:min-h-[380px] sm:p-9"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="dark" className="bg-white/15 text-white backdrop-blur">
                {startup.category}
              </Badge>
              <Badge variant="dark" className="bg-white/15 text-white backdrop-blur">
                {startup.stage}
              </Badge>
              {startup.location ? (
                <Badge variant="dark" className="bg-white/15 text-white backdrop-blur">
                  <MapPin className="size-3" /> {startup.location}
                </Badge>
              ) : null}
              {isOwner ? (
                <Badge className="bg-emerald-400 text-emerald-950">
                  {startup.status === 'published' ? 'Published' : 'Draft'}
                </Badge>
              ) : null}
            </div>
            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-end gap-4">
                <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-[18px] border border-white/25 bg-white font-display text-2xl font-bold tracking-tight text-ink shadow-xl">
                  {startup.logoUrl ? (
                    <img src={startup.logoUrl} alt="" className="size-full object-cover" />
                  ) : (
                    startup.name.slice(0, 1)
                  )}
                </span>
                <div>
                  <h1 className="text-[34px] font-semibold leading-none tracking-[-0.045em] text-white sm:text-[48px]">
                    {startup.name}
                  </h1>
                  <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-white/75">
                    {startup.tagline}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-white/65">
                {startup.owner ? (
                  <>
                    <Avatar name={startup.owner.name} src={startup.owner.avatarUrl} size="sm" />
                    <span>
                      Founded by <span className="font-semibold text-white">{startup.owner.name}</span>
                    </span>
                  </>
                ) : null}
              </div>
            </div>
          </motion.div>
        </section>

        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-8">
            <section>
              <h2 className="text-[22px] font-semibold">About {startup.name}</h2>
              <p className="mt-3 max-w-2xl text-[14px] leading-[1.85] text-muted">
                {startup.description}
              </p>
              {facts.length ? (
                <div className="mt-6 flex flex-wrap gap-2.5">
                  {facts.map((fact) =>
                    fact.href ? (
                      <a
                        key={fact.label}
                        href={fact.href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-medium text-muted transition-colors hover:border-zinc-300 hover:text-ink"
                      >
                        <fact.icon className="size-3.5" />
                        {fact.label}
                        <ArrowUpRight className="size-3" />
                      </a>
                    ) : (
                      <span
                        key={fact.label}
                        className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-medium text-muted"
                      >
                        <fact.icon className="size-3.5" />
                        {fact.label}
                      </span>
                    ),
                  )}
                </div>
              ) : null}
            </section>

            {details.length ? (
              <section className="grid gap-4 sm:grid-cols-2">
                {details.map((detail) => (
                  <div
                    key={detail.label}
                    className="rounded-[20px] border border-line bg-white p-5 sm:p-6"
                  >
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">
                      {detail.label}
                    </h2>
                    <p className="mt-3 whitespace-pre-line text-[13px] leading-[1.8] text-muted">
                      {detail.value}
                    </p>
                  </div>
                ))}
              </section>
            ) : null}

            <section className="rounded-[20px] bg-[#f4f4f5] p-6 sm:p-7">
              <div className="flex items-center gap-3">
                <Avatar name={startup.owner?.name ?? 'Founder'} src={startup.owner?.avatarUrl} size="md" />
                <div>
                  <p className="text-sm font-semibold">{startup.owner?.name}</p>
                  <p className="text-[11px] text-muted">
                    {titleCase(startup.owner?.role ?? 'founder')}
                  </p>
                </div>
              </div>
              <p className="mt-4 max-w-xl text-[13px] leading-[1.8] text-muted">
                {startup.owner?.bio ??
                  'The founder is building in public on Ellipse. Reach out through a help request to start a conversation.'}
              </p>
            </section>
          </div>

          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-[0_20px_50px_-40px_rgba(9,9,11,0.35)] sm:p-6">
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-subtle">
                    Raised
                  </p>
                  <p className="mt-1 font-display text-[32px] font-semibold leading-none tracking-[-0.04em]">
                    {formatMoney(startup.funded, startup.currency)}
                  </p>
                </div>
                <span className="rounded-full bg-panel px-2.5 py-1 text-[10px] font-semibold">
                  {startup.progress}%
                </span>
              </div>
              <p className="mt-2 text-[11px] text-subtle">
                of {formatMoney(startup.fundingGoal, startup.currency)} goal
              </p>
              <Progress value={startup.progress} className="mt-4" />

              <div className="mt-5 grid grid-cols-2 divide-x divide-line rounded-[16px] bg-panel py-3">
                <div className="px-4">
                  <p className="text-[16px] font-semibold">{startup.investorCount}</p>
                  <p className="text-[10px] text-subtle">Backers</p>
                </div>
                <div className="px-4">
                  <p className="text-[16px] font-semibold">{startup.helpCount}</p>
                  <p className="text-[10px] text-subtle">Help offers</p>
                </div>
              </div>

              <div className="mt-5 space-y-2.5">
                <Button className="w-full" onClick={openFund} disabled={isOwner}>
                  <DollarSign className="size-4" />
                  Fund this startup
                </Button>
                <Button variant="secondary" className="w-full" onClick={openHelp}>
                  <HeartHandshake className="size-4" />
                  Request help
                </Button>
                {isOwner ? (
                  <p className="text-center text-[10px] text-subtle">
                    You own this startup, so investing is disabled.
                  </p>
                ) : null}
              </div>

              <div className="mt-6 border-t border-line pt-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-[12px] font-semibold uppercase tracking-[0.14em] text-subtle">
                    Recent backers
                  </h2>
                  <span className="text-[10px] text-subtle">{timeAgo(startup.createdAt)}</span>
                </div>
                <div className="mt-3 space-y-3">
                  {startup.recentInvestors.length ? (
                    startup.recentInvestors.map((investor) => (
                      <div key={investor.id} className="flex items-start gap-2.5">
                        <Avatar name={investor.name} src={investor.avatarUrl} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="truncate text-[12px] font-semibold">{investor.name}</p>
                            <p className="shrink-0 text-[11px] font-semibold">
                              {formatMoney(investor.amount, startup.currency)}
                            </p>
                          </div>
                          {investor.message ? (
                            <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted">
                              “{investor.message}”
                            </p>
                          ) : (
                            <p className="mt-0.5 text-[10px] text-subtle">
                              Backed {timeAgo(investor.createdAt)}
                            </p>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-[11px] leading-relaxed text-subtle">
                      Be the first to back {startup.name}. Every commitment is a signal.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-[18px] bg-[#f4f4f5] p-4">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
              <p className="text-[11px] leading-relaxed text-muted">
                Every startup on Ellipse is published by its founding team. Commitments are
                recorded in the platform and shared with the founder.
              </p>
            </div>
          </aside>
        </div>

        {related.length ? (
          <section className="mt-14 border-t border-line pt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-subtle">
                  Keep exploring
                </p>
                <h2 className="mt-2 text-[22px] font-semibold">
                  {related.every((item) => item.category === startup.category)
                    ? `More in ${startup.category}`
                    : 'More from the ecosystem'}
                </h2>
              </div>
              <Link
                to="/explore"
                className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted transition-colors hover:text-ink"
              >
                View all startups <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item, index) => (
                <motion.div
                  key={item.id}
                  initial={reduced ? false : { opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  transition={{ duration: 0.45, delay: index * 0.05, ease: [0.16, 1, 0.3, 1] }}
                >
                  <StartupCard startup={item} />
                </motion.div>
              ))}
            </div>
          </section>
        ) : null}
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 pb-[max(env(safe-area-inset-bottom),12px)] pt-3 shadow-[0_-12px_32px_-24px_rgba(9,9,11,0.35)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-md gap-2">
          <Button className="flex-1" onClick={openFund} disabled={isOwner}>
            <DollarSign className="size-4" />
            Fund
          </Button>
          <Button variant="secondary" className="flex-1" onClick={openHelp}>
            <HeartHandshake className="size-4" />
            Request help
          </Button>
        </div>
      </div>
      <SiteFooter ticker={false} />

      <Modal
        open={fundOpen}
        onClose={() => {
          setFundOpen(false)
          resetFundCaptcha()
        }}
        title={`Fund ${startup.name}`}
        description="Back this team with a commitment. The founder will see your note."
        footer={null}
      >
        <form onSubmit={handleFund} className="space-y-4">
          <Field label="Amount" htmlFor="amount" hint="Minimum commitment is $10." required>
            <Input
              id="amount"
              type="number"
              min={10}
              step={10}
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              required
            />
          </Field>
          <div className="flex flex-wrap gap-2">
            {[500, 1000, 5000, 25000].map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAmount(String(value))}
                className="rounded-full border border-line px-3 py-1.5 text-[11px] font-semibold text-muted hover:border-ink hover:text-ink"
              >
                {formatMoney(value)}
              </button>
            ))}
          </div>
          <Field label="Note to the founder" htmlFor="fund-message" hint="Optional. Max 500 characters.">
            <Textarea
              id="fund-message"
              value={fundMessage}
              maxLength={500}
              onChange={(event) => setFundMessage(event.target.value)}
              placeholder="Why are you backing this team?"
              className="min-h-24"
            />
          </Field>
          <TurnstileWidget key={fundCaptchaKey} onToken={setFundCaptchaToken} />

          <Button
            type="submit"
            className="w-full"
            loading={submitting}
            disabled={turnstileEnabled && !fundCaptchaToken}
          >
            Commit {formatMoney(Number(amount) || 0)}
          </Button>
          <p className="text-center text-[10px] leading-relaxed text-subtle">
            Commitments are recorded against this startup and shared with its founder. When card
            checkout is enabled, you&rsquo;ll finish on Stripe&rsquo;s secure checkout before the
            commitment is confirmed.
          </p>
        </form>
      </Modal>

      <Modal
        open={helpOpen}
        onClose={() => {
          setHelpOpen(false)
          resetHelpCaptcha()
        }}
        title={`Offer help to ${startup.name}`}
        description="Tell the founder how you can help. They will receive your note and contact email."
      >
        <form onSubmit={handleHelp} className="space-y-4">
          <Field label="How can you help?" htmlFor="help-kind" required>
            <Select id="help-kind" value={helpKind} onChange={(event) => setHelpKind(event.target.value)}>
              {helpKinds.map((kind) => (
                <option key={kind.value} value={kind.value}>
                  {kind.label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Message" htmlFor="help-message" required>
            <Textarea
              id="help-message"
              value={helpMessage}
              onChange={(event) => setHelpMessage(event.target.value)}
              placeholder="Share relevant experience, an introduction, or a specific way you can support this team."
              minLength={10}
              maxLength={2000}
              required
            />
          </Field>
          <Field label="Contact email" htmlFor="help-email" required>
            <Input
              id="help-email"
              type="email"
              value={contactEmail}
              onChange={(event) => setContactEmail(event.target.value)}
              required
            />
          </Field>
          <TurnstileWidget key={helpCaptchaKey} onToken={setHelpCaptchaToken} />

          <Button
            type="submit"
            className="w-full"
            loading={submitting}
            disabled={turnstileEnabled && !helpCaptchaToken}
          >
            Send help request
          </Button>
        </form>
      </Modal>
    </div>
  )
}
