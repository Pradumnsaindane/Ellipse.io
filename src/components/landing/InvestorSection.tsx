import { ArrowRight, BadgeCheck, Bookmark, Search, Sparkles, X } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Reveal } from '@/components/ui/Reveal'
import { Skeleton } from '@/components/ui/Skeleton'
import { api } from '@/lib/api'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'
import { formatCompactMoney } from '@/lib/format'
import type { StartupSummary } from '@/lib/types'
import { useWatchlist } from '@/lib/watchlist'

const filterChips = ['All', 'AI & ML', 'Climate', 'Health', 'Fintech']

const tones = [
  'bg-teal-100 text-teal-700',
  'bg-lime-100 text-lime-700',
  'bg-rose-100 text-rose-700',
  'bg-amber-100 text-amber-700',
  'bg-sky-100 text-sky-700',
]

export function InvestorSection() {
  const [startups, setStartups] = useState<StartupSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [loadFailed, setLoadFailed] = useState(false)
  const [category, setCategory] = useState('All')
  const [searchOpen, setSearchOpen] = useState(false)
  const [query, setQuery] = useState('')
  const { isSaved, toggle, items: savedItems } = useWatchlist()

  useEffect(() => {
    let cancelled = false
    api
      .listStartups({ sort: 'trending', limit: 18 })
      .then((result) => {
        if (!cancelled) {
          setStartups(result.items)
          setLoadFailed(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    return startups
      .filter((item) => category === 'All' || item.category === category)
      .filter((item) => {
        if (!normalized) return true
        return (
          item.name.toLowerCase().includes(normalized) ||
          item.tagline.toLowerCase().includes(normalized) ||
          item.category.toLowerCase().includes(normalized) ||
          item.stage.toLowerCase().includes(normalized)
        )
      })
      .slice(0, 4)
  }, [startups, category, query])

  const handleBookmark = (startup: StartupSummary) => {
    const saved = toggle({
      id: startup.id,
      slug: startup.slug,
      name: startup.name,
      tagline: startup.tagline,
      category: startup.category,
      stage: startup.stage,
    })
    toast.success(saved ? `Saved ${startup.name} to watchlist.` : `Removed ${startup.name} from watchlist.`)
  }

  return (
    <section id="investors" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] bg-[#07141c] px-6 py-9 text-white sm:px-10 sm:py-12 lg:px-14 lg:py-14">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_18%,rgba(11,107,122,0.5),transparent_48%),radial-gradient(circle_at_12%_88%,rgba(244,184,96,0.14),transparent_42%)]" />
          <div className="bg-grid-soft pointer-events-none absolute inset-0 opacity-[0.06]" />

          <div className="relative grid items-center gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/60">
                <Sparkles className="size-3 text-accent" />
                For investors
              </span>
              <h2 className="mt-5 max-w-[430px] text-balance font-display text-[32px] font-semibold leading-[1.06] tracking-[-0.045em] text-white sm:text-[42px]">
                Find the teams worth your attention.
              </h2>
              <p className="mt-4 max-w-[430px] text-[13px] leading-[1.8] text-white/60 sm:text-[14px]">
                Every profile carries the context you need to decide whether to go deeper: the
                problem, the model, the traction, and the round. Then start a real conversation.
              </p>

              <div className="mt-6 space-y-2.5">
                {[
                  'Filter by industry, stage, and funding progress',
                  'Save promising teams to your personal watchlist',
                  'Track commitments and conversations in one workspace',
                ].map((line) => (
                  <div key={line} className="flex items-start gap-2.5 text-[12px] text-white/70">
                    <BadgeCheck className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                    {line}
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap gap-2.5">
                <Link
                  to={
                    category !== 'All'
                      ? `/explore?category=${encodeURIComponent(category)}`
                      : '/explore'
                  }
                  className={buttonStyles({
                    className: 'bg-white text-ink hover:bg-white/90',
                  })}
                >
                  Explore deal flow <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/signup?next=/explore"
                  className={buttonStyles({
                    variant: 'secondary',
                    className: 'border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.12]',
                  })}
                >
                  Create an account
                </Link>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-4 rounded-[28px] bg-white/[0.04] blur-2xl" />
              <div className="relative rounded-[20px] border border-white/15 bg-white/[0.07] p-3 backdrop-blur-xl">
                <div className="rounded-[14px] bg-white p-3.5 text-ink sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold">Live deal flow</p>
                      <p className="text-[9px] text-subtle">
                        {loading
                          ? 'Loading live profiles…'
                          : `${startups.length} published profiles · ${savedItems.length} saved`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchOpen((open) => !open)
                        if (searchOpen) setQuery('')
                      }}
                      aria-expanded={searchOpen}
                      aria-label={searchOpen ? 'Close deal flow search' : 'Search deal flow'}
                      className={cn(
                        'grid size-7 place-items-center rounded-full border transition-colors',
                        searchOpen
                          ? 'border-ink bg-ink text-white'
                          : 'border-line text-subtle hover:border-zinc-300 hover:text-ink',
                      )}
                    >
                      {searchOpen ? <X className="size-3.5" /> : <Search className="size-3.5" />}
                    </button>
                  </div>

                  {searchOpen ? (
                    <div className="mt-3">
                      <label htmlFor="investor-dealflow-search" className="sr-only">
                        Filter startups by name or category
                      </label>
                      <input
                        id="investor-dealflow-search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Filter by startup, stage, or tagline…"
                        className="h-9 w-full rounded-full border border-line bg-panel/40 px-3.5 text-[11px] text-ink outline-none transition-colors placeholder:text-subtle focus:border-zinc-300 focus:bg-white"
                      />
                    </div>
                  ) : null}

                  <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-0.5">
                    {filterChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        aria-pressed={category === chip}
                        onClick={() => setCategory(chip)}
                        className={cn(
                          'shrink-0 rounded-full px-2.5 py-1 text-[8.5px] font-semibold transition-colors',
                          category === chip
                            ? 'bg-ink text-white'
                            : 'border border-line text-muted hover:border-zinc-300 hover:text-ink',
                        )}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 space-y-1.5">
                    {loading ? (
                      Array.from({ length: 3 }).map((_, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2.5 rounded-[10px] border border-line p-2.5"
                        >
                          <Skeleton className="size-8 rounded-[8px]" />
                          <div className="flex-1 space-y-1.5">
                            <Skeleton className="h-3 w-28" />
                            <Skeleton className="h-2.5 w-36" />
                          </div>
                        </div>
                      ))
                    ) : loadFailed ? (
                      <div className="rounded-[12px] border border-dashed border-line bg-panel/40 p-5 text-center">
                        <p className="text-[11px] font-semibold text-ink">
                          Live deal flow could not load right now.
                        </p>
                        <Link
                          to="/explore"
                          className="mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-brand hover:underline"
                        >
                          Open Explore <ArrowRight className="size-3" />
                        </Link>
                      </div>
                    ) : filtered.length === 0 ? (
                      <div className="rounded-[12px] border border-dashed border-line bg-panel/40 p-5 text-center">
                        <p className="text-[11px] font-semibold text-ink">
                          No startups match this filter.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setCategory('All')
                            setQuery('')
                          }}
                          className="mt-2 text-[10px] font-semibold text-brand hover:underline"
                        >
                          Reset filters
                        </button>
                      </div>
                    ) : (
                      filtered.map((deal, index) => {
                        const saved = isSaved(deal.id)
                        return (
                          <div
                            key={deal.id}
                            className="group flex items-center gap-2.5 rounded-[10px] border border-line p-2.5 transition-colors hover:border-zinc-300 hover:bg-panel/40"
                          >
                            <Link
                              to={`/startups/${deal.slug}`}
                              className="flex min-w-0 flex-1 items-center gap-2.5"
                            >
                              <span
                                className={cn(
                                  'grid size-8 shrink-0 place-items-center overflow-hidden rounded-[8px] text-[10px] font-bold',
                                  tones[index % tones.length],
                                )}
                              >
                                {deal.logoUrl ? (
                                  <img
                                    src={deal.logoUrl}
                                    alt=""
                                    className="size-full object-cover"
                                  />
                                ) : (
                                  deal.name.slice(0, 1)
                                )}
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-[10.5px] font-semibold text-ink group-hover:underline">
                                  {deal.name}
                                </p>
                                <p className="truncate text-[8.5px] text-subtle">
                                  {deal.category} · {deal.stage}
                                </p>
                              </div>
                              <div className="hidden w-24 sm:block">
                                <div className="flex items-center justify-between text-[8px]">
                                  <span className="font-semibold">
                                    {formatCompactMoney(deal.funded, deal.currency)}
                                  </span>
                                  <span className="text-subtle">{deal.progress}%</span>
                                </div>
                                <div className="mt-1 h-1 rounded-full bg-panel">
                                  <div
                                    className="h-1 rounded-full bg-brand"
                                    style={{ width: `${Math.min(100, deal.progress)}%` }}
                                  />
                                </div>
                                <p className="mt-0.5 text-[7px] text-subtle">
                                  of {formatCompactMoney(deal.fundingGoal, deal.currency)}
                                </p>
                              </div>
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleBookmark(deal)}
                              aria-pressed={saved}
                              aria-label={
                                saved
                                  ? `Remove ${deal.name} from watchlist`
                                  : `Save ${deal.name} to watchlist`
                              }
                              className={cn(
                                'grid size-7 shrink-0 place-items-center rounded-full border transition-colors',
                                saved
                                  ? 'border-brand/30 bg-brand-soft text-brand'
                                  : 'border-transparent text-subtle hover:border-line hover:bg-white hover:text-ink',
                              )}
                            >
                              <Bookmark className={cn('size-3', saved && 'fill-current')} />
                            </button>
                          </div>
                        )
                      })
                    )}
                  </div>
                </div>
                <p className="px-1 pt-2 text-[8px] text-white/40">
                  Live profiles fetched from the Ellipse ecosystem. Saved startups sync to your
                  browser watchlist.
                </p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
