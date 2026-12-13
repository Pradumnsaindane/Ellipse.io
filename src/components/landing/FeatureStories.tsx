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
import type { LucideIcon } from 'lucide-react'
import featureChart from '@/assets/landing/feature-chart.jpg'
import featureTransactions from '@/assets/landing/feature-transactions.jpg'
import { Reveal } from '@/components/ui/Reveal'
import { cn } from '@/lib/cn'

function FeatureText({
  icon: Icon,
  title,
  copy,
  label = 'Check Pricing',
}: {
  icon: LucideIcon
  title: React.ReactNode
  copy: string
  label?: string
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
      <a
        href="/#pricing"
        className="mt-7 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-[12px] font-semibold text-white transition-colors hover:bg-ink/90"
      >
        {label}
        <ChevronRight className="size-3.5" />
      </a>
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

function PaymentCardVisual() {
  return (
    <div className="flex min-h-[340px] items-center justify-center rounded-[25px] bg-[#f4f4f5] p-7 sm:p-10">
      <div className="relative aspect-[1.62] w-full max-w-[440px] overflow-hidden rounded-[18px] bg-[#17181a] p-6 text-white shadow-[0_30px_60px_-28px_rgba(9,9,11,0.55)] ring-1 ring-black/20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,rgba(255,255,255,0.12),transparent_40%),radial-gradient(circle_at_85%_90%,rgba(255,255,255,0.06),transparent_45%)]" />
        <div className="relative flex h-full flex-col justify-between">
          <div className="flex items-start justify-between">
            <span className="flex items-center gap-2">
              <span className="grid size-5 place-items-center rounded-full bg-white/10">
                <span className="size-2 rounded-full bg-white/70" />
              </span>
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
            <span className="font-display text-[28px] font-semibold tracking-[-0.04em] text-white/25 sm:text-[34px]">
              Ellipse
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export function FeatureStories() {
  return (
    <section className="container-page space-y-24 pt-28 sm:space-y-32 sm:pt-36">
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
            copy="Each component is modular, reusable, and optimized for real-world use cases. Teams can move faster while maintaining consistency."
          />
          <div>
            <div className="rounded-[25px] bg-[#f4f4f5] p-4 sm:p-7">
              <img
                src={featureChart}
                alt="Currency performance dashboard with a line chart"
                loading="lazy"
                className="w-full rounded-[16px] object-cover shadow-[0_18px_40px_-28px_rgba(9,9,11,0.4)]"
              />
            </div>
            <Caption
              icon={TrendingUp}
              title="Performance Driven"
              copy="Visual and functional coherence."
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
              copy="Optimized structure ensures fast loading and smooth interactions."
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
              copy="We focus on systems that reduce complexity while enabling flexibility. The result is a product experience that feels intuitive."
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
            copy="Built for teams that value speed and structure, this demo adapts to startups, companies, and established products."
          />
          <div>
            <div className="rounded-[25px] bg-[#f4f4f5] p-4 sm:p-7">
              <img
                src={featureTransactions}
                alt="Ellipse transaction dashboard with transfers and balances"
                loading="lazy"
                className="w-full rounded-[16px] object-cover"
              />
            </div>
            <Caption
              icon={Layers}
              title="Digital Excellence"
              copy="Structure ensures fast loading."
            />
          </div>
        </div>
      </Reveal>

      <div className="sr-only">
        <a href="/explore" className="inline-flex items-center gap-1">
          Explore startups <ArrowUpRight className={cn('size-3')} />
        </a>
      </div>
    </section>
  )
}
