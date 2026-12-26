import { ArrowRight, CheckCheck, Compass, Globe2, Layers3, Sparkles, Users } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { AwardLaurel } from '@/components/landing/AwardLaurel'
import { StartupCard } from '@/components/startups/StartupCard'
import { Reveal } from '@/components/ui/Reveal'
import { Skeleton } from '@/components/ui/Skeleton'
import { Stars } from '@/components/ui/Stars'
import { api } from '@/lib/api'
import { buttonStyles } from '@/lib/buttonStyles'
import type { PaginatedStartups } from '@/lib/types'

export function EcosystemSection() {
  const reduced = useReducedMotion()
  const [data, setData] = useState<PaginatedStartups | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    api
      .listStartups({ sort: 'trending', limit: 3 })
      .then((result) => {
        if (!cancelled) setData(result)
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stats = [
    {
      icon: Globe2,
      score: data ? `${data.total}+` : 'Live',
      label: 'Startups Building',
      stars: true,
    },
    {
      icon: CheckCheck,
      score: data ? `${data.categories.length || 10}+` : 'Curated',
      label: 'Industries',
      stars: false,
    },
    {
      icon: Sparkles,
      score: '$199',
      label: 'Annual Starter Plan',
      stars: true,
    },
  ]

  const networkStats = [
    {
      icon: Compass,
      value: data ? `${data.total}` : '—',
      label: data?.total === 1 ? 'startup building in public' : 'startups building in public',
    },
    {
      icon: Layers3,
      value: data ? `${data.categories.length || '10'}+` : '—',
      label: 'industries represented',
    },
    { icon: Users, value: '3', label: 'ways to help: fund, mentor, partner' },
  ]

  return (
    <section id="ecosystem" className="container-page scroll-mt-28 pt-16 sm:pt-20">
      <Reveal className="flex flex-col items-center gap-7 text-center">
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8">
          <AwardLaurel
            label={
              <>
                Founder-Ready
                <br />
                Startup Workspace
              </>
            }
          />
          <span className="hidden h-10 w-px bg-line sm:block" aria-hidden="true" />
          <AwardLaurel
            label={
              <>
                Built for
                <br />
                Investor Discovery
              </>
            }
          />
        </div>

        <p className="text-[13px] text-muted sm:text-[14px]">
          Trusted by founders, backers, and operators building companies in the open
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {stats.map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-2.5 rounded-full border border-line bg-white px-4 py-2.5 shadow-[0_1px_0_rgba(9,9,11,0.03)] sm:px-5"
            >
              <item.icon className="size-4 text-muted" strokeWidth={1.7} aria-hidden="true" />
              <span className="flex items-baseline gap-1.5">
                <span className="text-[13px] font-semibold">{item.score}</span>
                <span className="text-[12px] text-muted">{item.label}</span>
              </span>
              {item.stars ? <Stars count={5} size={10} className="hidden sm:inline-flex" /> : null}
            </div>
          ))}
        </div>
      </Reveal>

      <div className="mt-10 grid gap-3 rounded-[20px] border border-line bg-white p-2 sm:grid-cols-3">
        {networkStats.map((stat) => (
          <div
            key={stat.label}
            className="flex items-center gap-3 rounded-[14px] px-4 py-3.5 transition-colors hover:bg-panel/60"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-[10px] bg-panel text-ink">
              <stat.icon className="size-4" strokeWidth={1.8} />
            </span>
            <div>
              <p className="font-display text-[20px] font-semibold leading-none tracking-[-0.03em]">
                {stat.value}
              </p>
              <p className="mt-1 text-[10px] leading-tight text-muted">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {error ? (
          <div className="col-span-full rounded-[20px] border border-dashed border-line bg-panel/40 p-10 text-center">
            <p className="text-sm font-semibold">The ecosystem is taking a moment to load.</p>
            <p className="mt-1 text-[12px] text-muted">
              You can still browse every published startup on the explore page.
            </p>
            <Link to="/explore" className={buttonStyles({ variant: 'secondary', size: 'sm', className: 'mt-4' })}>
              Browse startups <ArrowRight className="size-3.5" />
            </Link>
          </div>
        ) : data ? (
          data.items.map((startup, index) => (
            <motion.div
              key={startup.id}
              initial={reduced ? false : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.55, delay: index * 0.07, ease: [0.16, 1, 0.3, 1] }}
            >
              <StartupCard startup={startup} />
            </motion.div>
          ))
        ) : (
          Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-[20px] border border-line bg-white">
              <Skeleton className="aspect-[1.9] rounded-none" />
              <div className="space-y-3 p-5">
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-3/5" />
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-8 w-28 rounded-full" />
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  )
}
