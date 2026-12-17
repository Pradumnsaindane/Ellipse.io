import { ArrowRight, Compass, Layers3, ShieldCheck, Users } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { StartupCard } from '@/components/startups/StartupCard'
import { Reveal } from '@/components/ui/Reveal'
import { Skeleton } from '@/components/ui/Skeleton'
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
      <Reveal className="flex flex-col items-center text-center">
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-5">
          {['Founder-ready profiles', 'Investor-ready context'].map((award) => (
            <div
              key={award}
              className="flex items-center gap-3 font-display text-[13px] font-semibold text-ink"
            >
              <span aria-hidden="true" className="h-10 w-5 rounded-[50%] border-l border-zinc-300" />
              {award}
              <span aria-hidden="true" className="h-10 w-5 rounded-[50%] border-r border-zinc-300" />
            </div>
          ))}
        </div>
        <p className="mt-7 text-[15px] text-muted">
          Built for founders, investors, operators, and the teams behind ambitious ideas
        </p>
        <div className="mt-6 grid w-full max-w-[620px] grid-cols-1 gap-2 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, value: 'Verified', label: 'Founder profiles' },
            { icon: Compass, value: 'Live', label: 'Startup discovery' },
            { icon: Users, value: 'Direct', label: 'Founder collaboration' },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-center gap-3 rounded-[14px] border border-line bg-white px-3 py-3"
            >
              <item.icon className="size-4 text-brand" strokeWidth={1.8} />
              <div className="text-left">
                <p className="text-[12px] font-semibold">{item.value}</p>
                <p className="text-[9.5px] text-subtle">{item.label}</p>
              </div>
            </div>
          ))}
        </div>
      </Reveal>

      <div className="mt-8 grid gap-3 rounded-[20px] border border-line bg-white p-2 sm:grid-cols-3">
        {stats.map((stat) => (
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
