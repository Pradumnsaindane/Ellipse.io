import {
  ArrowUpRight,
  ChevronRight,
  Cloud,
  CreditCard,
  Layers,
  RefreshCw,
  TrendingUp,
  Zap,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '@/assets/ellipse-logo.png'
import avatarMaya from '@/assets/people/woman-3.jpg'
import avatarFounder from '@/assets/people/man-4.jpg'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/lib/cn'

function FeatureText({
  icon: Icon,
  title,
  copy,
  label = 'Check Pricing',
  to = '/#pricing',
}: {
  icon: LucideIcon
  title: React.ReactNode
  copy: string
  label?: string
  to?: string
}) {
  return (
    <div className="max-w-[460px]">
      <span className="grid size-14 place-items-center rounded-[17px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
        <Icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
      </span>
      <h2 className="mt-7 text-[34px] font-semibold leading-[1.08] tracking-[-0.04em] sm:text-[44px] lg:text-[50px]">
        {title}
      </h2>
      <p className="mt-5 max-w-[390px] text-[14px] leading-[1.8] text-muted sm:text-[15px]">
        {copy}
      </p>
      <Link
        to={to}
        className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[12px] font-semibold text-white transition-colors hover:bg-ink/90"
      >
        {label}
        <ChevronRight className="size-3.5" />
      </Link>
    </div>
  )
}

function Caption({
  icon: Icon,
  title,
  copy,
}: {
  icon: LucideIcon
  title: string
  copy: string
}) {
  return (
    <div className="mt-5 flex items-start gap-4 rounded-[18px] border border-line bg-white p-4 sm:p-5">
      <span className="grid size-11 shrink-0 place-items-center rounded-[13px] border border-line bg-white">
        <Icon className="size-4" strokeWidth={1.7} aria-hidden="true" />
      </span>
      <div>
        <h3 className="text-[15px] font-semibold">{title}</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted">{copy}</p>
      </div>
    </div>
  )
}

function InteractiveChartStoryVisual() {
  const reduced = useReducedMotion()
  const [windowMode, setWindowMode] = useState<'30d' | '90d'>('90d')
  const points =
    windowMode === '90d'
      ? [28, 36, 33, 52, 48, 66, 61, 79, 86, 94]
      : [42, 48, 56, 54, 67, 74, 71, 82, 89, 96]

  const width = 320
  const height = 112
  const max = 100
  const min = 20
  const step = width / (points.length - 1)
  const coords = points.map((pt, i) => {
    const x = i * step
    const y = height - ((pt - min) / (max - min)) * (height - 16) - 8
    return `${x},${y}`
  })
  const line = `M ${coords.join(' L ')}`

  return (
    <div className="rounded-[25px] bg-[#f4f4f5] p-5 sm:p-8">
      <div className="rounded-[20px] border border-line bg-white p-5 shadow-[0_18px_40px_-28px_rgba(9,9,11,0.35)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-ink">
              {windowMode === '90d' ? 'Raised $845,000 USD' : 'Committed +$120,000'}
            </p>
            <p className="mt-0.5 text-[10px] text-subtle">Nimbus Labs · {windowMode} sample</p>
          </div>
          <button
            type="button"
            onClick={() => setWindowMode((m) => (m === '90d' ? '30d' : '90d'))}
            className="rounded-full bg-panel px-3 py-1 text-[10px] font-semibold text-ink transition-colors hover:bg-panel-2"
          >
            {windowMode === '90d' ? 'Switch 30d' : 'Switch 90d'}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-[1fr_auto] items-center gap-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-[116px] w-full overflow-visible">
            <line
              x1="0"
              x2={width}
              y1={height * 0.52}
              y2={height * 0.52}
              stroke="#e4e4e7"
              strokeDasharray="3 4"
            />
            <motion.path
              key={windowMode}
              d={line}
              fill="none"
              stroke="#0b6b7a"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={reduced ? false : { pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />
            <circle
              cx={width}
              cy={height - ((points[points.length - 1] - min) / (max - min)) * (height - 16) - 8}
              r="3.8"
              fill="#ffffff"
              stroke="#0b6b7a"
              strokeWidth="2.2"
            />
          </svg>
          <div className="space-y-4 text-right text-[9px] font-medium tabular-nums text-subtle">
            <p>$845k</p>
            <p>$520k</p>
            <p>$180k</p>
          </div>
        </div>

        <div className="mt-2 flex items-center justify-between text-[9px] text-subtle">
          <span>{windowMode === '90d' ? '90 days ago' : 'A month ago'}</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  )
}

function PaymentCardVisual() {
  const reduced = useReducedMotion()

  return (
    <div className="flex min-h-[340px] items-center justify-center rounded-[25px] bg-[#f4f4f5] p-7 sm:p-10">
      <motion.div
        whileHover={reduced ? undefined : { rotateX: 3, rotateY: -4, y: -4 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="relative aspect-[1.62] w-full max-w-[440px] overflow-hidden rounded-[18px] bg-[#17181a] p-6 text-white shadow-[0_30px_60px_-28px_rgba(9,9,11,0.55)] ring-1 ring-black/20"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,0.12),transparent_40%),radial-gradient(circle_at_85%_90%,rgba(11,107,122,0.28),transparent_50%)]" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="flex items-center gap-2">
              <img src={logo} alt="" className="size-5 invert" />
              <span className="text-sm font-semibold tracking-tight">ellipse</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="size-5 rounded-full bg-[#eb001b]" />
              <span className="-ml-2.5 size-5 rounded-full bg-[#f79e1b]/90" />
            </span>
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-7 w-9 rounded-[5px] bg-linear-to-br from-zinc-200 to-zinc-400 opacity-80" />
              <span className="grid size-6 place-items-center rounded-full border border-white/40">
                <span className="size-2.5 rounded-full border border-white/60" />
              </span>
            </div>
            <span className="font-display text-[28px] font-semibold tracking-[-0.04em] text-white/30 sm:text-[34px]">
              Ellipse
            </span>
          </div>
        </div>
      </motion.div>
    </div>
  )
}

function ActivityBentoStoryVisual() {
  return (
    <div className="rounded-[25px] bg-[#f4f4f5] p-5 sm:p-8">
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-[16px] border border-line bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="grid size-8 place-items-center rounded-full bg-panel text-[11px] font-semibold text-ink">
              ↑
            </span>
            <div>
              <p className="text-[11px] font-semibold text-ink">Northline Ventures</p>
              <p className="text-[9.5px] text-subtle">Committed · Seed round</p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-emerald-700">+$250,000</span>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-[16px] border border-line bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2">
              <span className="grid size-6 place-items-center rounded-full bg-brand-soft text-[9px] font-bold text-brand">
                $
              </span>
              <span className="text-[11px] font-semibold text-ink">USD</span>
            </div>
            <p className="mt-5 text-[9.5px] text-subtle">Nimbus Labs goal</p>
            <p className="mt-0.5 font-display text-[20px] font-semibold leading-none tracking-[-0.04em] text-ink">
              $845,000
            </p>
          </div>

          <div className="flex flex-col items-center justify-center rounded-[16px] border border-line bg-white p-4 text-center shadow-xs">
            <img
              src={avatarMaya}
              alt="Maya Chen, founder on Ellipse"
              className="size-12 rounded-full object-cover ring-2 ring-panel"
            />
            <p className="mt-2.5 text-[11px] font-semibold text-ink">Maya Chen</p>
            <p className="text-[9px] text-subtle">Founder · Nimbus Labs</p>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-[16px] border border-line bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3">
            <img src={avatarFounder} alt="" className="size-7 rounded-full object-cover" />
            <div>
              <p className="text-[11px] font-semibold text-ink">Help offer · Mentorship</p>
              <p className="text-[9.5px] text-subtle">Arjun Patel · Open</p>
            </div>
          </div>
          <span className="text-[10px] font-semibold text-brand">Reply →</span>
        </div>
      </div>
    </div>
  )
}

export function FeatureStories() {
  return (
    <section className="container-page space-y-24 pt-24 sm:space-y-32 sm:pt-32">
      <Reveal>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <FeatureText
            icon={Zap}
            title={
              <>
                Turning Complex
                <br className="hidden sm:block" /> Systems Into Clear,
                <br className="hidden sm:block" /> Scalable Solutions
              </>
            }
            copy="Each component of your startup workspace is connected — funding momentum, backer activity, and round milestones stay clear as you scale."
          />
          <div>
            <InteractiveChartStoryVisual />
            <Caption
              icon={TrendingUp}
              title="Performance Driven"
              copy="Live funding telemetry and visual coherence across every round."
            />
          </div>
        </div>
      </Reveal>

      <Reveal>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="order-2 lg:order-1">
            <PaymentCardVisual />
            <Caption
              icon={Cloud}
              title="Digital Excellence"
              copy="Structured funding commitments with verified founders and Stripe-ready checkout."
            />
          </div>
          <div className="order-1 lg:order-2 lg:justify-self-end">
            <FeatureText
              icon={CreditCard}
              title={
                <>
                  Creating Reliable
                  <br className="hidden sm:block" /> Platforms That Scale
                  <br className="hidden sm:block" /> With Your Business
                </>
              }
              copy="From Starter launches at $199/year to Advanced operations at $999/year with AI Copilot and custom domain support."
            />
          </div>
        </div>
      </Reveal>

      <Reveal>
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <FeatureText
            icon={RefreshCw}
            title={
              <>
                Upgrade Your
                <br className="hidden sm:block" /> Productivity with
                <br className="hidden sm:block" /> Modern Design
              </>
            }
            copy="Built for teams that value speed and structure — manage startups, investor commitments, and help requests in one workspace."
            label="Open Workspace"
            to="/dashboard"
          />
          <div>
            <ActivityBentoStoryVisual />
            <Caption
              icon={Layers}
              title="Collaborative Momentum"
              copy="Structured commitments and operator intros in one inbox."
            />
          </div>
        </div>
      </Reveal>

      <div className="sr-only">
        <Link to="/explore" className="inline-flex items-center gap-1">
          Explore startups <ArrowUpRight className={cn('size-3')} />
        </Link>
      </div>
    </section>
  )
}
