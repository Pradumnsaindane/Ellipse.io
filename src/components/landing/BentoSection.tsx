import {
  ArrowUpRight,
  CircleDollarSign,
  Compass,
  HeartHandshake,
  Rocket,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/lib/cn'

function Card({
  children,
  className,
  to,
  label,
  ctaLabel = 'Explore',
}: {
  children: ReactNode
  className?: string
  to: string
  label: string
  ctaLabel?: string
}) {
  return (
    <Link
      to={to}
      aria-label={label}
      className={cn(
        'group relative flex h-full flex-col overflow-hidden rounded-[24px] border border-line bg-[#f7f7f8] p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-[0_28px_60px_-42px_rgba(9,9,11,0.35)] sm:p-7',
        className,
      )}
    >
      {children}
      <span className="mt-auto inline-flex items-center gap-1.5 pt-5 text-[11px] font-semibold text-ink">
        {ctaLabel}
        <ArrowUpRight className="size-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
      </span>
    </Link>
  )
}

function Icon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="grid size-11 place-items-center rounded-[13px] border border-line bg-white text-ink shadow-[0_2px_10px_-6px_rgba(9,9,11,0.2)] transition-transform duration-300 group-hover:scale-105">
      <Icon className="size-[18px]" strokeWidth={1.7} aria-hidden="true" />
    </span>
  )
}

export function BentoSection() {
  const reduced = useReducedMotion()

  return (
    <section id="features" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          <span className="size-1.5 rounded-full bg-brand" />
          Built for the whole journey
        </span>
        <h2 className="mt-4 text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[46px]">
          Everything a startup needs to move from idea to momentum.
        </h2>
        <p className="mt-4 max-w-xl text-pretty text-[14px] leading-relaxed text-muted sm:text-[15px]">
          One profile connects your story, your numbers, and the people who can help. No separate
          tools, no scattered introductions.
        </p>
      </Reveal>

      <Reveal className="mt-10" delay={80}>
        <div className="grid gap-4 lg:grid-cols-12">
          <Card
            to="/signup?next=/publish"
            label="Publish your startup on Ellipse"
            ctaLabel="Start publishing"
            className="lg:col-span-5 lg:row-span-2"
          >
            <Icon icon={Rocket} />
            <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.02em]">Publish your startup</h3>
            <p className="mt-2 max-w-[320px] text-[13px] leading-relaxed text-muted">
              Share the business, the story, and the round in a profile that feels like your home on
              the web.
            </p>
            <div className="mt-6 rounded-[16px] border border-line bg-white p-3.5 shadow-[0_16px_40px_-30px_rgba(9,9,11,0.3)] transition-transform duration-300 group-hover:-translate-y-0.5">
              <div className="flex items-center gap-2">
                <span className="grid size-8 place-items-center rounded-[9px] bg-ink font-display text-[12px] font-bold text-white">
                  N
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-semibold text-ink">Nimbus Labs</p>
                  <p className="mt-0.5 truncate text-[8px] text-subtle">AI &amp; ML · Seed · San Francisco</p>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[8px] font-semibold text-emerald-700">
                  Published
                </span>
              </div>
              <div className="mt-3 rounded-[9px] bg-panel/50 px-2.5 py-2">
                <p className="text-[7px] font-semibold uppercase tracking-[0.12em] text-subtle">
                  Tagline
                </p>
                <p className="mt-0.5 text-[9px] leading-snug text-muted">
                  The AI control plane for cloud costs.
                </p>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-[8px] border border-line px-2.5 py-1.5">
                  <p className="text-[7px] font-semibold uppercase tracking-[0.12em] text-subtle">
                    Raising
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-ink">$2.5m</p>
                </div>
                <div className="rounded-[8px] border border-line px-2.5 py-1.5">
                  <p className="text-[7px] font-semibold uppercase tracking-[0.12em] text-subtle">
                    Funding
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold text-ink">$845k · 34%</p>
                </div>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-panel">
                  <motion.div
                    className="h-1 rounded-full bg-brand"
                    initial={reduced ? { width: '34%' } : { width: 0 }}
                    whileInView={{ width: '34%' }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
                <span className="text-[7px] font-medium text-subtle">to goal</span>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Startup profile', 'Funding goal', 'Team & traction'].map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-line bg-white px-2.5 py-1 text-[9px] font-medium text-muted"
                >
                  {item}
                </span>
              ))}
            </div>
          </Card>

          <Card
            to="/explore"
            label="Discover startups with context"
            ctaLabel="Browse ecosystem"
            className="lg:col-span-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <Icon icon={Compass} />
                <h3 className="mt-5 text-[19px] font-semibold tracking-[-0.02em]">
                  Discover with context
                </h3>
                <p className="mt-2 max-w-[330px] text-[13px] leading-relaxed text-muted">
                  Filter by industry, stage, and momentum. See the business model and traction
                  before you reach out.
                </p>
              </div>
              <span className="hidden rounded-full border border-line bg-white px-3 py-1.5 text-[9px] font-semibold text-muted sm:inline">
                Every stage
              </span>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              {[
                { name: 'Nimbus Labs', detail: 'AI infra · Seed · $845k', tone: 'bg-teal-100 text-teal-700' },
                { name: 'Verdant Grid', detail: 'Climate · Series A · $600k', tone: 'bg-lime-100 text-lime-700' },
              ].map((startup) => (
                <div
                  key={startup.name}
                  className="flex items-center gap-2.5 rounded-[12px] border border-line bg-white p-2.5 transition-colors group-hover:border-zinc-300"
                >
                  <span className={cn('grid size-8 place-items-center rounded-[8px] text-[10px] font-bold', startup.tone)}>
                    {startup.name.slice(0, 1)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-semibold text-ink">{startup.name}</p>
                    <p className="truncate text-[8px] text-subtle">{startup.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card
            to="/explore"
            label="Fund startups with clarity"
            ctaLabel="See active rounds"
            className="lg:col-span-4"
          >
            <Icon icon={CircleDollarSign} />
            <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.02em]">Fund with clarity</h3>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Commit with context. Every pledge is recorded with the founder and the round.
            </p>
            <div className="mt-5 rounded-[12px] border border-line bg-white p-3">
              <div className="flex items-end justify-between">
                <p className="font-display text-[22px] font-semibold leading-none tracking-[-0.04em]">
                  $1.2m
                </p>
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[8px] font-semibold text-brand">
                  60%
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-panel">
                <motion.div
                  className="h-1.5 rounded-full bg-brand"
                  initial={reduced ? { width: '60%' } : { width: 0 }}
                  whileInView={{ width: '60%' }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <p className="mt-2 text-[8px] text-subtle">of $2.0m seed target</p>
            </div>
          </Card>

          <Card
            to="/explore"
            label="Offer help that actually lands"
            ctaLabel="Offer help"
            className="lg:col-span-3"
          >
            <Icon icon={HeartHandshake} />
            <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.02em]">Offer real help</h3>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Mentorship, intros, hiring, customers — specific offers beat vague encouragement.
            </p>
            <div className="mt-5 flex items-center gap-2 rounded-[10px] border border-line bg-white p-2.5">
              <span className="grid size-6 place-items-center rounded-full bg-amber-100 text-[8px] font-bold text-amber-700">
                LO
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[9px] font-semibold text-ink">Mentorship</p>
                <p className="truncate text-[8px] text-subtle">“Happy to review your GTM plan.”</p>
              </div>
            </div>
          </Card>

          <Card
            to="/dashboard"
            label="Understand your growth"
            ctaLabel="Open analytics"
            className="lg:col-span-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Icon icon={TrendingUp} />
                <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.02em]">Understand growth</h3>
                <p className="mt-2 max-w-[260px] text-[12px] leading-relaxed text-muted">
                  Funding, backers, and help requests in one view — with the signals that matter.
                </p>
              </div>
              <span className="rounded-full bg-emerald-50 px-2 py-1 text-[8px] font-semibold text-emerald-700">
                +24.8%
              </span>
            </div>
            <div className="mt-4 flex h-16 items-end gap-1.5">
              {[24, 31, 27, 42, 38, 52, 48, 61, 57, 72].map((height, index) => (
                <motion.span
                  key={index}
                  className={cn('flex-1 rounded-t-[3px]', index > 6 ? 'bg-brand' : 'bg-brand/20')}
                  initial={reduced ? { height: `${height}%` } : { height: 0 }}
                  whileInView={{ height: `${height}%` }}
                  viewport={{ once: true }}
                  transition={{
                    duration: 0.55,
                    delay: index * 0.04,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              ))}
            </div>
          </Card>

          <Card
            to="/copilot"
            label="Meet your business copilot"
            ctaLabel="Open Copilot"
            className="lg:col-span-7"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <Icon icon={Sparkles} />
                <h3 className="mt-5 text-[17px] font-semibold tracking-[-0.02em]">
                  A copilot for the next move
                </h3>
                <p className="mt-2 max-w-[340px] text-[12px] leading-relaxed text-muted">
                  Workspace-aware signals point to the highest-leverage action — not another
                  dashboard to maintain.
                </p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[8px] font-semibold text-muted">
                <Users className="size-2.5" /> Founder workspace
              </span>
            </div>
            <div className="mt-4 space-y-1.5">
              {[
                'Publish a traction update — backers respond 2.3× more after a milestone.',
                'Three backers came from founder intros. Ask for two more warm paths.',
                'Reply to open help requests within 48h to keep momentum.',
              ].map((line, index) => (
                <div
                  key={line}
                  className="flex items-center gap-2 rounded-[9px] border border-line bg-white px-2.5 py-2 transition-colors group-hover:border-zinc-300"
                >
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-brand-soft text-[8px] font-bold text-brand">
                    {index + 1}
                  </span>
                  <p className="text-[9px] leading-snug text-muted">{line}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </Reveal>
    </section>
  )
}
