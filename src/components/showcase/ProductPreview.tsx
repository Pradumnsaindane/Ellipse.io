import {
  ArrowUpRight,
  Bell,
  ChevronRight,
  CircleDollarSign,
  Compass,
  LayoutDashboard,
  Rocket,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useId, useState, type ReactElement } from 'react'
import { Link } from 'react-router-dom'
import { AnimatedNumber } from '@/components/ui/AnimatedNumber'
import { cn } from '@/lib/cn'

export type PreviewVariant = 'overview' | 'growth' | 'investors' | 'funding' | 'copilot'

const sidebar: Array<{
  icon: typeof LayoutDashboard
  label: string
  variant: PreviewVariant
}> = [
  { icon: LayoutDashboard, label: 'Overview', variant: 'overview' },
  { icon: TrendingUp, label: 'Growth', variant: 'growth' },
  { icon: Users, label: 'Investors', variant: 'investors' },
  { icon: Rocket, label: 'Funding', variant: 'funding' },
  { icon: Sparkles, label: 'Copilot', variant: 'copilot' },
]

const fundingSeries = [18, 24, 21, 32, 28, 41, 38, 52, 49, 63, 58, 74]
const growthSeries = [26, 34, 31, 46, 42, 57, 51, 68, 64, 79, 72, 88]

function money(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}m`
  if (value >= 1_000) return `$${Math.round(value / 1_000)}k`
  return `$${Math.round(value)}`
}

function AreaChart({
  points,
  tone = 'brand',
  compact = false,
}: {
  points: number[]
  tone?: 'brand' | 'ink' | 'amber'
  compact?: boolean
}) {
  const reduced = useReducedMotion()
  const rawId = useId()
  const gradientId = `preview-fill-${tone}-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`
  const max = Math.max(...points)
  const min = Math.min(...points)
  const width = 320
  const height = compact ? 74 : 104
  const step = width / (points.length - 1)
  const coords = points.map((point, index) => {
    const x = index * step
    const y = height - ((point - min) / Math.max(1, max - min)) * (height - 14) - 7
    return `${x},${y}`
  })
  const line = `M ${coords.join(' L ')}`
  const area = `${line} L ${width},${height} L 0,${height} Z`
  const stroke = tone === 'amber' ? '#c28224' : tone === 'ink' ? '#18181b' : '#0b6b7a'

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-full w-full overflow-visible"
      role="img"
      aria-label="Animated funding trend preview"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.24" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.55, 0.85].map((ratio) => (
        <line
          key={ratio}
          x1="0"
          x2={width}
          y1={height * ratio}
          y2={height * ratio}
          stroke="currentColor"
          strokeOpacity="0.09"
          strokeDasharray="3 5"
        />
      ))}
      <motion.path
        d={area}
        fill={`url(#${gradientId})`}
        initial={reduced ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.7, delay: 0.15 }}
      />
      <motion.path
        d={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.15, ease: [0.16, 1, 0.3, 1] }}
      />
      <circle
        cx={width}
        cy={height - ((points[points.length - 1] - min) / Math.max(1, max - min)) * (height - 14) - 7}
        r="3.2"
        fill="white"
        stroke={stroke}
        strokeWidth="2"
      />
    </svg>
  )
}

function MiniBars({ values, amber = false }: { values: number[]; amber?: boolean }) {
  const reduced = useReducedMotion()
  const max = Math.max(...values)
  return (
    <div className="flex h-full items-end gap-1.5" aria-hidden="true">
      {values.map((value, index) => (
        <motion.span
          key={index}
          className={cn('flex-1 rounded-t-[3px]', amber ? 'bg-amber-400/80' : 'bg-brand/70')}
          initial={reduced ? false : { height: 0 }}
          animate={{ height: `${Math.max(12, (value / max) * 100)}%` }}
          transition={{ duration: 0.6, delay: index * 0.035, ease: [0.16, 1, 0.3, 1] }}
        />
      ))}
    </div>
  )
}

function Stat({
  label,
  value,
  change,
  format,
}: {
  label: string
  value: number
  change: string
  format: (value: number) => string
}) {
  return (
    <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
      <p className="text-[8px] font-medium uppercase tracking-[0.12em] text-subtle">{label}</p>
      <p className="mt-1 font-display text-[16px] font-semibold leading-none tracking-[-0.04em] text-ink">
        <AnimatedNumber value={value} format={format} />
      </p>
      <p className="mt-1 text-[8px] font-medium text-emerald-600">{change}</p>
    </div>
  )
}

function Overview() {
  return (
    <div className="grid gap-2.5">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="Raised" value={845_000} change="+12.4% mo" format={money} />
        <Stat label="Backers" value={18} change="+3 this month" format={(v) => String(Math.round(v))} />
        <Stat label="Runway" value={14} change="on plan" format={(v) => `${Math.round(v)} mo`} />
      </div>
      <div className="grid gap-2 sm:grid-cols-[1.35fr_0.85fr]">
        <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] font-semibold text-ink">Funding momentum</p>
              <p className="text-[7px] text-subtle">Last 90 days · preview data</p>
            </div>
            <span className="rounded-full bg-brand-soft px-1.5 py-0.5 text-[7px] font-semibold text-brand">
              +24.8%
            </span>
          </div>
          <div className="mt-1.5 h-[62px] text-brand">
            <AreaChart points={fundingSeries} compact />
          </div>
        </div>
        <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
          <p className="text-[9px] font-semibold text-ink">Investor interest</p>
          <div className="mt-2 space-y-1.5">
            {[
              { name: 'Northline', amount: '$250k', tone: 'bg-teal-100 text-teal-700' },
              { name: 'Lena Ortiz', amount: '$90k', tone: 'bg-violet-100 text-violet-700' },
              { name: 'Sam Rivera', amount: '$45k', tone: 'bg-amber-100 text-amber-700' },
            ].map((investor) => (
              <div key={investor.name} className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'grid size-5 place-items-center rounded-full text-[7px] font-bold',
                    investor.tone,
                  )}
                >
                  {investor.name.slice(0, 1)}
                </span>
                <span className="min-w-0 flex-1 truncate text-[8px] font-medium text-ink">
                  {investor.name}
                </span>
                <span className="text-[8px] font-semibold text-ink">{investor.amount}</span>
              </div>
            ))}
          </div>
          <div className="mt-2 h-1 rounded-full bg-panel">
            <div className="h-1 w-[68%] rounded-full bg-brand" />
          </div>
          <p className="mt-1 text-[7px] text-subtle">68% to seed target</p>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <span className="grid size-6 place-items-center rounded-[7px] bg-ink text-white">
          <Sparkles className="size-3" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[8px] font-semibold text-ink">Copilot signal</p>
          <p className="truncate text-[7px] text-subtle">
            Publish a traction update — backers respond 2.3× more often after a milestone.
          </p>
        </div>
        <ChevronRight className="size-3 text-subtle" />
      </div>
    </div>
  )
}

function Growth() {
  return (
    <div className="grid gap-2.5">
      <div className="grid grid-cols-3 gap-2">
        <Stat label="MRR" value={42_000} change="+18.2% mo" format={money} />
        <Stat label="CAC" value={380} change="-9.1% mo" format={(v) => `$${Math.round(v)}`} />
        <Stat label="NRR" value={118} change="+6 pts" format={(v) => `${Math.round(v)}%`} />
      </div>
      <div className="grid gap-2 sm:grid-cols-[1.25fr_0.95fr]">
        <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] font-semibold text-ink">Revenue growth</p>
              <p className="text-[7px] text-subtle">Monthly recurring · preview data</p>
            </div>
            <span className="inline-flex items-center gap-0.5 text-[7px] font-semibold text-emerald-600">
              <TrendingUp className="size-2.5" /> 18.2%
            </span>
          </div>
          <div className="mt-1.5 h-[62px] text-ink">
            <AreaChart points={growthSeries} tone="ink" compact />
          </div>
        </div>
        <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
          <p className="text-[9px] font-semibold text-ink">Acquisition mix</p>
          <div className="mt-2 space-y-1.5">
            {[
              ['Founder intros', 42],
              ['Organic search', 28],
              ['Ecosystem events', 18],
              ['Paid experiments', 12],
            ].map(([label, value]) => (
              <div key={String(label)}>
                <div className="flex items-center justify-between text-[7px]">
                  <span className="text-muted">{label}</span>
                  <span className="font-semibold text-ink">{value}%</span>
                </div>
                <div className="mt-0.5 h-1 rounded-full bg-panel">
                  <div className="h-1 rounded-full bg-brand" style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-semibold text-ink">Activation by cohort</p>
          <span className="text-[7px] text-subtle">Last 6 weeks</span>
        </div>
        <div className="mt-2 h-10">
          <MiniBars values={[38, 44, 41, 56, 61, 68, 72]} />
        </div>
      </div>
    </div>
  )
}

function Investors() {
  const deals = [
    { name: 'Northline Ventures', stage: 'Diligence', value: '$250k', tone: 'bg-teal-100 text-teal-700' },
    { name: 'Lena Ortiz', stage: 'Intro call', value: '$90k', tone: 'bg-violet-100 text-violet-700' },
    { name: 'Founder syndicate', stage: 'Term sheet', value: '$400k', tone: 'bg-amber-100 text-amber-700' },
  ]
  return (
    <div className="grid gap-2.5">
      <div className="flex items-center justify-between rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <div>
          <p className="text-[9px] font-semibold text-ink">Investor pipeline</p>
          <p className="text-[7px] text-subtle">24 active conversations · preview data</p>
        </div>
        <span className="rounded-full bg-ink px-2 py-1 text-[7px] font-semibold text-white">
          +6 this week
        </span>
      </div>
      <div className="space-y-1.5">
        {deals.map((deal) => (
          <div
            key={deal.name}
            className="flex items-center gap-2 rounded-[10px] border border-black/[0.06] bg-white p-2.5"
          >
            <span className={cn('grid size-7 place-items-center rounded-[7px] text-[9px] font-bold', deal.tone)}>
              {deal.name.slice(0, 1)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[8px] font-semibold text-ink">{deal.name}</p>
              <p className="text-[7px] text-subtle">{deal.stage}</p>
            </div>
            <div className="text-right">
              <p className="text-[8px] font-semibold text-ink">{deal.value}</p>
              <p className="text-[7px] text-emerald-600">warm</p>
            </div>
            <ChevronRight className="size-3 text-subtle" />
          </div>
        ))}
      </div>
      <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-semibold text-ink">Diligence progress</p>
          <span className="text-[7px] font-semibold text-brand">60%</span>
        </div>
        <div className="mt-1.5 h-1.5 rounded-full bg-panel">
          <div className="h-1.5 w-[60%] rounded-full bg-brand" />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-1.5 text-[7px] text-muted">
          <span>Data room ✓</span>
          <span>References ✓</span>
          <span>Deep dive ·</span>
        </div>
      </div>
    </div>
  )
}

function Funding() {
  return (
    <div className="grid gap-2.5">
      <div className="rounded-[10px] bg-ink p-3 text-white">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[8px] uppercase tracking-[0.14em] text-white/50">Seed round</p>
            <p className="mt-1 font-display text-[20px] font-semibold leading-none tracking-[-0.04em]">
              $1.2m <span className="text-[11px] font-normal text-white/50">of $2.0m</span>
            </p>
          </div>
          <span className="rounded-full bg-white/15 px-2 py-1 text-[7px] font-semibold">60%</span>
        </div>
        <div className="mt-2.5 h-1.5 rounded-full bg-white/15">
          <div className="h-1.5 w-[60%] rounded-full bg-accent" />
        </div>
        <div className="mt-2 flex items-center justify-between text-[7px] text-white/55">
          <span>8 commitments</span>
          <span>18 days left</span>
        </div>
      </div>
      <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[9px] font-semibold text-ink">Recent commitments</p>
          <span className="text-[7px] text-subtle">Illustrative preview</span>
        </div>
        <div className="mt-2 space-y-1.5">
          {[
            ['Northline Ventures', '$250k', '2h ago'],
            ['Lena Ortiz', '$90k', 'Yesterday'],
            ['Sam Rivera', '$45k', '3d ago'],
          ].map(([name, amount, when]) => (
            <div key={name} className="flex items-center gap-2">
              <span className="grid size-5 place-items-center rounded-full bg-panel text-[7px] font-bold text-ink">
                {name.slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1 truncate text-[8px] font-medium text-ink">{name}</span>
              <span className="text-[8px] font-semibold text-ink">{amount}</span>
              <span className="w-9 text-right text-[7px] text-subtle">{when}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <p className="text-[9px] font-semibold text-ink">Funding momentum</p>
        <div className="mt-1 h-10 text-brand">
          <AreaChart points={fundingSeries} compact />
        </div>
      </div>
    </div>
  )
}

function Copilot() {
  return (
    <div className="grid gap-2.5">
      <div className="flex items-center gap-2 rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <span className="grid size-6 place-items-center rounded-[7px] bg-ink text-white">
          <Sparkles className="size-3" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[9px] font-semibold text-ink">Ellipse Copilot</p>
          <p className="text-[7px] text-subtle">Workspace-aware guidance · illustrative preview</p>
        </div>
        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[7px] font-semibold text-brand">
          Preview
        </span>
      </div>
      <div className="ml-auto max-w-[85%] rounded-[10px] rounded-br-[3px] bg-ink px-2.5 py-2 text-[8px] leading-relaxed text-white">
        Where should we focus this month?
      </div>
      <div className="rounded-[10px] rounded-bl-[3px] border border-black/[0.06] bg-white p-2.5">
        <p className="text-[8px] leading-relaxed text-ink">
          Three signals stand out from your workspace:
        </p>
        <div className="mt-2 space-y-1.5">
          {[
            'PulseCare is 12% to goal — a traction update is the highest-leverage next step.',
            'Three backers came from founder intros. Ask for two more warm paths.',
            'Help requests answered within 48h get 2.3× more repeat offers.',
          ].map((line, index) => (
            <div key={line} className="flex gap-1.5">
              <span className="mt-0.5 grid size-3.5 shrink-0 place-items-center rounded-full bg-brand-soft text-[7px] font-bold text-brand">
                {index + 1}
              </span>
              <p className="text-[7.5px] leading-[1.5] text-muted">{line}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-[10px] border border-black/[0.06] bg-white p-2.5">
        <div className="flex items-center justify-between">
          <p className="text-[8px] font-semibold text-ink">Projected runway impact</p>
          <span className="text-[7px] font-semibold text-emerald-600">+3.1 months</span>
        </div>
        <div className="mt-1.5 h-10">
          <MiniBars values={[32, 38, 36, 46, 44, 55, 61, 68]} amber />
        </div>
        <p className="mt-1 text-[6.5px] text-subtle">
          Illustrative forecast. Connect an AI provider for live analysis.
        </p>
      </div>
    </div>
  )
}

const variants: Record<PreviewVariant, () => ReactElement> = {
  overview: Overview,
  growth: Growth,
  investors: Investors,
  funding: Funding,
  copilot: Copilot,
}

export function ProductPreview({
  variant = 'overview',
  className,
  compact = false,
  interactive = false,
  onVariantChange,
  footerLinkTo = '/explore',
  footerLinkLabel = 'Explore the live app',
}: {
  variant?: PreviewVariant
  className?: string
  compact?: boolean
  interactive?: boolean
  onVariantChange?: (next: PreviewVariant) => void
  footerLinkTo?: string | null
  footerLinkLabel?: string
}) {
  const [internalVariant, setInternalVariant] = useState<PreviewVariant>(variant)
  const activeVariant = onVariantChange ? variant : interactive ? internalVariant : variant
  const Content = variants[activeVariant]
  const reduced = useReducedMotion()

  const handleSelect = (next: PreviewVariant) => {
    if (onVariantChange) {
      onVariantChange(next)
    } else if (interactive) {
      setInternalVariant(next)
    }
  }

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[18px] border border-black/10 bg-[#0c0d0f] p-1.5 text-ink shadow-[0_40px_100px_-50px_rgba(9,9,11,0.65)]',
        className,
      )}
      aria-label="Ellipse product preview with illustrative data"
    >
      <div className="flex items-center gap-1 px-1 pb-1.5 pt-0.5">
        <span className="size-1.5 rounded-full bg-white/20" />
        <span className="size-1.5 rounded-full bg-white/15" />
        <span className="size-1.5 rounded-full bg-white/10" />
        <span className="mx-auto flex items-center gap-1 rounded-full bg-white/[0.07] px-2 py-0.5 text-[6.5px] font-medium text-white/45">
          <span className="size-1 rounded-full bg-emerald-400" />
          app.ellipse.io/dashboard
        </span>
      </div>
      <div className="overflow-hidden rounded-[12px] bg-[#f6f7f8]">
        <div className="flex items-center justify-between border-b border-black/[0.06] bg-white px-2.5 py-1.5">
          <div className="flex items-center gap-1.5">
            <span className="grid size-4 place-items-center rounded-full bg-ink text-[6px] font-bold text-white">
              E
            </span>
            <span className="text-[8px] font-semibold text-ink">Nimbus Labs</span>
            <span className="rounded-full bg-panel px-1.5 py-0.5 text-[6px] font-medium text-subtle">
              Founder
            </span>
          </div>
          <div className="flex items-center gap-1.5 text-subtle">
            {interactive ? (
              <div className="hidden items-center gap-0.5 sm:flex" role="tablist" aria-label="Workspace preview views">
                {sidebar.map((item) => (
                  <button
                    key={item.variant}
                    type="button"
                    role="tab"
                    aria-selected={activeVariant === item.variant}
                    onClick={() => handleSelect(item.variant)}
                    className={cn(
                      'rounded-full px-1.5 py-0.5 text-[6.5px] font-semibold transition-colors',
                      activeVariant === item.variant
                        ? 'bg-ink text-white'
                        : 'text-subtle hover:bg-panel hover:text-ink',
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <Search className="size-2.5" aria-hidden="true" />
                <Bell className="size-2.5" aria-hidden="true" />
              </>
            )}
            <span className="grid size-4 place-items-center rounded-full bg-brand-soft text-[6px] font-bold text-brand">
              MC
            </span>
          </div>
        </div>
        <div className="grid grid-cols-[26px_minmax(0,1fr)]">
          <aside className="border-r border-black/[0.05] bg-white/60 px-1 py-2">
            <div className="space-y-1">
              {sidebar.map((item) => {
                const isActive = activeVariant === item.variant
                const buttonClasses = cn(
                  'grid h-5 w-full place-items-center rounded-[5px] transition-colors',
                  isActive
                    ? 'bg-ink text-white'
                    : interactive
                      ? 'text-subtle hover:bg-panel hover:text-ink'
                      : 'text-subtle',
                )
                return interactive ? (
                  <button
                    key={item.label}
                    type="button"
                    title={item.label}
                    aria-label={`Preview ${item.label}`}
                    onClick={() => handleSelect(item.variant)}
                    className={buttonClasses}
                  >
                    <item.icon className="size-2.5" />
                  </button>
                ) : (
                  <span key={item.label} title={item.label} className={buttonClasses}>
                    <item.icon className="size-2.5" />
                  </span>
                )
              })}
              {interactive ? (
                <Link
                  to="/explore"
                  title="Explore ecosystem"
                  aria-label="Explore live ecosystem"
                  className="grid h-5 w-full place-items-center rounded-[5px] text-subtle transition-colors hover:bg-panel hover:text-ink"
                >
                  <Compass className="size-2.5" />
                </Link>
              ) : null}
            </div>
          </aside>
          <div className={cn('min-w-0 p-2', compact && 'p-1.5')}>
            <div className="mb-2 flex items-center justify-between">
              <div>
                <p className="text-[8px] font-semibold text-ink">
                  {activeVariant === 'growth'
                    ? 'Growth analytics'
                    : activeVariant === 'investors'
                      ? 'Investor pipeline'
                      : activeVariant === 'funding'
                        ? 'Funding round'
                        : activeVariant === 'copilot'
                          ? 'Business copilot'
                          : 'Good morning, Maya'}
                </p>
                <p className="text-[6.5px] text-subtle">
                  {activeVariant === 'copilot'
                    ? 'Signals from your workspace'
                    : 'Illustrative workspace view.'}
                </p>
              </div>
              <span className="inline-flex items-center gap-0.5 rounded-full border border-black/[0.06] bg-white px-1.5 py-0.5 text-[6px] font-medium text-muted">
                <CircleDollarSign className="size-2" /> USD
              </span>
            </div>
            <motion.div
              key={activeVariant}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            >
              <Content />
            </motion.div>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between px-1 pb-0.5 pt-1.5">
        <span className="text-[6px] text-white/35">Illustrative product preview</span>
        {footerLinkTo ? (
          <Link
            to={footerLinkTo}
            className="inline-flex items-center gap-0.5 text-[6px] font-medium text-white/60 transition-colors hover:text-white"
          >
            {footerLinkLabel} <ArrowUpRight className="size-2" />
          </Link>
        ) : (
          <span className="text-[6px] font-medium text-white/40">{footerLinkLabel}</span>
        )}
      </div>
    </div>
  )
}
