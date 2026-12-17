import { Compass, Search, SlidersHorizontal, Sparkles, X } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { StartupCard } from '@/components/startups/StartupCard'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/lib/buttonStyles'
import { Input, Select } from '@/components/ui/Input'
import { Skeleton } from '@/components/ui/Skeleton'
import { usePageTitle } from '@/hooks/usePageTitle'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { PaginatedStartups } from '@/lib/types'

const fallbackCategories = [
  'All',
  'AI & ML',
  'SaaS',
  'Fintech',
  'Health',
  'Climate',
  'Commerce',
  'Education',
  'Robotics',
  'Food & Beverage',
  'Logistics',
]

const stages = ['All', 'Idea', 'Pre-seed', 'Seed', 'Series A', 'Series B+', 'Revenue']

type Sort = 'newest' | 'trending' | 'most_funded' | 'goal'
const PAGE_SIZE = 9

export default function ExplorePage() {
  usePageTitle('Explore startups')
  const [params] = useSearchParams()
  const initialCategory = params.get('category')?.trim() || 'All'
  const initialStage = params.get('stage')?.trim() || 'All'
  const initialSearch = params.get('q')?.trim() || ''
  const [search, setSearch] = useState(initialSearch)
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch)
  const [category, setCategory] = useState(initialCategory)
  const [stage, setStage] = useState(initialStage)
  const [sort, setSort] = useState<Sort>('newest')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<PaginatedStartups | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadToken, setReloadToken] = useState(0)
  const reduced = useReducedMotion()

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 320)
    return () => window.clearTimeout(timer)
  }, [search])

  useEffect(() => {
    let cancelled = false
    queueMicrotask(() => {
      setLoading(true)
      setError(null)
    })
    api
      .listStartups({
        q: debouncedSearch || undefined,
        category,
        stage,
        sort,
        page,
        limit: PAGE_SIZE,
      })
      .then((result) => {
        if (!cancelled) setData(result)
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
  }, [debouncedSearch, category, stage, sort, page, reloadToken])

  const categories = data?.categories?.length ? ['All', ...data.categories] : fallbackCategories
  const hasFilters = Boolean(debouncedSearch) || category !== 'All' || stage !== 'All'

  const resultLabel = useMemo(() => {
    if (loading || !data) return 'Finding ambitious teams…'
    return `${data.total} ${data.total === 1 ? 'startup' : 'startups'} building what comes next`
  }, [data, loading])

  const resetFilters = () => {
    setSearch('')
    setDebouncedSearch('')
    setCategory('All')
    setStage('All')
    setSort('newest')
    setPage(1)
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main>
        <section className="relative overflow-hidden border-b border-line/80">
          <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#f5f5f6] via-white to-white" />
          <div className="hero-speckle pointer-events-none absolute inset-0 opacity-50" aria-hidden="true" />
          <div className="container-page relative py-14 sm:py-20">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[11px] font-semibold">
                <Compass className="size-3.5" />
                Discover what&rsquo;s next
              </span>
              <h1 className="mt-5 text-balance text-[38px] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-[54px]">
                Explore startups building the future
              </h1>
              <p className="mt-4 max-w-xl text-pretty text-[14px] leading-[1.75] text-muted sm:text-[15px]">
                Browse ambitious teams, understand their business, back their progress, or offer
                the help they need to reach the next milestone.
              </p>
            </div>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-subtle" />
                <Input
                  id="startup-search"
                  name="q"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search startups, industries, or ideas"
                  aria-label="Search startups"
                  className="h-12 rounded-full border-line bg-white pl-11 pr-10 shadow-[0_2px_12px_-8px_rgba(9,9,11,0.2)]"
                />
                {search ? (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    aria-label="Clear search"
                    className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-subtle hover:bg-panel hover:text-ink"
                  >
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-2">
                <div className="w-32">
                  <Select
                    id="startup-stage"
                    name="stage"
                    value={stage}
                    onChange={(event) => {
                      setStage(event.target.value)
                      setPage(1)
                    }}
                    aria-label="Filter by stage"
                    className="h-12 rounded-full bg-white"
                  >
                    {stages.map((option) => (
                      <option key={option} value={option}>
                        {option === 'All' ? 'All stages' : option}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="w-36">
                  <Select
                    id="startup-sort"
                    name="sort"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value as Sort)
                      setPage(1)
                    }}
                    aria-label="Sort startups"
                    className="h-12 rounded-full bg-white"
                  >
                    <option value="newest">Newest</option>
                    <option value="trending">Trending</option>
                    <option value="most_funded">Most funded</option>
                    <option value="goal">Largest goal</option>
                  </Select>
                </div>
              </div>
            </div>

            <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
              <SlidersHorizontal className="mr-1 size-3.5 shrink-0 text-subtle" />
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setCategory(item)
                    setPage(1)
                  }}
                  className={cn(
                    'shrink-0 rounded-full border px-3.5 py-2 text-[11px] font-semibold transition-colors',
                    category === item
                      ? 'border-ink bg-ink text-white'
                      : 'border-line bg-white text-muted hover:border-zinc-300 hover:text-ink',
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="container-page py-10 sm:py-14">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-muted">
                {loading && data ? 'Updating results…' : resultLabel}
              </p>
              {data && !loading ? (
                <p className="mt-1 text-[11px] text-subtle">
                  {data.total > 0
                    ? `Showing ${(data.page - 1) * PAGE_SIZE + 1}–${Math.min(data.page * PAGE_SIZE, data.total)} of ${data.total} · page ${data.page} of ${data.totalPages}`
                    : `Page ${data.page} of ${data.totalPages}`}
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-3">
              {hasFilters ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted hover:text-ink"
                >
                  <X className="size-3.5" />
                  Clear filters
                </button>
              ) : null}
              <Link to="/publish" className={buttonStyles({ size: 'sm', className: 'h-9' })}>
                <Sparkles className="size-3.5" />
                Publish yours
              </Link>
            </div>
          </div>

          {hasFilters ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-medium text-subtle">Active filters</span>
              {debouncedSearch ? (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-medium text-muted transition-colors hover:border-zinc-300 hover:text-ink"
                >
                  &ldquo;{debouncedSearch}&rdquo;
                  <X className="size-3" />
                </button>
              ) : null}
              {category !== 'All' ? (
                <button
                  type="button"
                  onClick={() => {
                    setCategory('All')
                    setPage(1)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-medium text-muted transition-colors hover:border-zinc-300 hover:text-ink"
                >
                  {category}
                  <X className="size-3" />
                </button>
              ) : null}
              {stage !== 'All' ? (
                <button
                  type="button"
                  onClick={() => {
                    setStage('All')
                    setPage(1)
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-medium text-muted transition-colors hover:border-zinc-300 hover:text-ink"
                >
                  {stage}
                  <X className="size-3" />
                </button>
              ) : null}
            </div>
          ) : null}

          {loading && data ? (
            <div className="mt-4 h-0.5 overflow-hidden rounded-full bg-panel">
              {reduced ? (
                <div className="h-full w-full rounded-full bg-brand/50" />
              ) : (
                <motion.div
                  className="h-full w-1/3 rounded-full bg-brand/70"
                  initial={{ x: '-100%' }}
                  animate={{ x: '300%' }}
                  transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}
            </div>
          ) : null}

          {error ? (
            <div className="mt-10 rounded-[20px] border border-red-100 bg-red-50/60 p-8 text-center">
              <p className="text-sm font-semibold text-red-700">We couldn&rsquo;t load startups.</p>
              <p className="mt-1 text-[13px] text-red-600/80">{error}</p>
              <Button
                variant="secondary"
                size="sm"
                className="mt-4"
                onClick={() => setReloadToken((value) => value + 1)}
              >
                Try again
              </Button>
            </div>
          ) : null}

          {!error && loading && !data ? (
            <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, index) => (
                <div key={index} className="overflow-hidden rounded-[20px] border border-line bg-white">
                  <Skeleton className="aspect-[1.9] rounded-none" />
                  <div className="space-y-3 p-5">
                    <Skeleton className="h-4 w-4/5" />
                    <Skeleton className="h-3 w-3/5" />
                    <Skeleton className="h-2 w-full" />
                    <Skeleton className="h-8 w-28 rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {!error && data && data.items.length > 0 ? (
            <div
              className={cn(
                'mt-7 grid gap-5 transition-opacity duration-300 sm:grid-cols-2 lg:grid-cols-3',
                loading && 'pointer-events-none opacity-50',
              )}
            >
              {data.items.map((startup, index) => (
                <motion.div
                  key={startup.id}
                  initial={reduced ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.045, ease: [0.16, 1, 0.3, 1] }}
                >
                  <StartupCard startup={startup} />
                </motion.div>
              ))}
            </div>
          ) : null}

          {!error && !loading && data && data.items.length === 0 ? (
            <div className="mt-10 rounded-[24px] border border-dashed border-line bg-panel/50 px-6 py-16 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-white shadow-sm">
                <Search className="size-5 text-subtle" />
              </span>
              <h2 className="mt-4 text-xl font-semibold">No startups match those filters</h2>
              <p className="mx-auto mt-2 max-w-md text-[13px] text-muted">
                Try a different industry or stage. New teams publish on Ellipse every week.
              </p>
              <Button variant="secondary" size="sm" className="mt-5" onClick={resetFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}

          {data && data.totalPages > 1 ? (
            <div className="mt-10 flex items-center justify-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                Previous
              </Button>
              {Array.from({ length: data.totalPages }).map((_, index) => {
                const number = index + 1
                if (
                  data.totalPages > 7 &&
                  number !== 1 &&
                  number !== data.totalPages &&
                  Math.abs(number - page) > 1
                ) {
                  if (number === 2 || number === data.totalPages - 1) {
                    return (
                      <span key={number} className="px-1 text-xs text-subtle">
                        …
                      </span>
                    )
                  }
                  return null
                }
                return (
                  <button
                    key={number}
                    type="button"
                    onClick={() => setPage(number)}
                    aria-current={page === number ? 'page' : undefined}
                    className={cn(
                      'grid size-9 place-items-center rounded-full text-[12px] font-semibold transition-colors',
                      page === number ? 'bg-ink text-white' : 'border border-line text-muted hover:text-ink',
                    )}
                  >
                    {number}
                  </button>
                )
              })}
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= data.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </section>
      </main>
      <SiteFooter ticker={false} />
    </div>
  )
}
