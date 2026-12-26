import { ArrowRight, BadgeCheck, Check, Info, Minus, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import pricingHeader from '@/assets/landing/pricing-header.jpg'
import { Reveal } from '@/components/ui/Reveal'
import { useAuth } from '@/lib/auth-context'
import { buttonStyles } from '@/lib/buttonStyles'
import { PLAN_COMPARISON, PLANS } from '@/lib/plans'

export function PricingSection() {
  const { user } = useAuth()
  const starter = PLANS[0]
  const advanced = PLANS[1]

  return (
    <section id="pricing" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <span className="font-display text-xl font-semibold">$</span>
        </span>
        <h2 className="mt-6 max-w-2xl text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[44px] lg:text-[50px]">
          Stay in Control with Seamless Access
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Annual plans built for ambitious startups. Publish with Starter or unlock AI tools and
          custom domains with Advanced.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {[
            { icon: BadgeCheck, label: 'Annual billing · USD' },
            { icon: ShieldCheck, label: 'No card to explore' },
            { icon: Zap, label: 'AI & Domain tools' },
          ].map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[11px] font-medium"
            >
              <item.icon className="size-4 text-ink" strokeWidth={1.8} aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>
      </Reveal>

      <Reveal className="mx-auto mt-10 max-w-[960px]" delay={80}>
        <div className="grid items-stretch gap-5 sm:grid-cols-2">
          <div className="flex flex-col rounded-[25px] bg-[#f4f4f5] p-3 transition-transform duration-300 hover:-translate-y-0.5">
            <div className="flex h-[65px] items-center justify-between px-4">
              <span className="text-lg font-semibold text-ink">{starter.name}</span>
              <span className="rounded-full border border-line bg-white px-3 py-1 text-[10px] font-semibold text-muted">
                {starter.badge}
              </span>
            </div>
            <div className="flex flex-1 flex-col rounded-[20px] bg-white p-6 sm:p-7">
              <div>
                <div className="flex items-end gap-1.5">
                  <span className="font-display text-[46px] font-semibold leading-none tracking-[-0.05em]">
                    ${starter.annualPrice}
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] font-medium text-muted">/year</p>
                <p className="mt-1 text-[11px] text-subtle">
                  Equivalent to {starter.monthlyEquivalent}/month · billed annually
                </p>
              </div>

              <Link
                to={
                  user
                    ? `/dashboard?tab=billing&plan=${starter.id}`
                    : `/signup?plan=${starter.id}&next=/dashboard`
                }
                className={buttonStyles({
                  variant: 'subtle',
                  className: 'mt-6 w-full bg-[#e4e4e7] text-ink hover:bg-[#d9d9de]',
                })}
              >
                {user ? 'Select Starter in workspace' : starter.cta}
                <ArrowRight className="size-4" />
              </Link>

              <ul className="mt-6 space-y-3">
                {starter.features.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 text-[13px] font-medium">
                    <BadgeCheck
                      className="mt-0.5 size-[18px] shrink-0 fill-ink text-white"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span className="text-ink">{benefit}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-auto flex items-start gap-1.5 pt-6 text-[9.5px] leading-relaxed text-subtle">
                <Info className="mt-0.5 size-3 shrink-0" />
                Online subscription checkout is not active yet. Plan selection saves your workspace
                tier with zero charge.
              </p>
            </div>
          </div>

          <div className="relative flex flex-col overflow-hidden rounded-[25px] bg-[#0b1f3a] p-3 ring-2 ring-ink transition-transform duration-300 hover:-translate-y-0.5">
            <img
              src={pricingHeader}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 size-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-linear-to-r from-[#0a2144]/90 via-[#0a2144]/65 to-[#102b50]/35" />
            <div className="relative flex h-[65px] items-center justify-between px-4">
              <span className="text-lg font-semibold text-white">{advanced.name}</span>
              <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold text-ink">
                Recommended
              </span>
            </div>
            <div className="relative flex flex-1 flex-col rounded-[20px] bg-white p-6 sm:p-7">
              <div>
                <div className="flex items-end gap-1.5">
                  <span className="font-display text-[46px] font-semibold leading-none tracking-[-0.05em]">
                    ${advanced.annualPrice}
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] font-medium text-muted">/year</p>
                <p className="mt-1 text-[11px] text-subtle">
                  Equivalent to {advanced.monthlyEquivalent}/month · billed annually
                </p>
              </div>

              <Link
                to={
                  user
                    ? `/dashboard?tab=billing&plan=${advanced.id}`
                    : `/signup?plan=${advanced.id}&next=/dashboard`
                }
                className={buttonStyles({ className: 'mt-6 w-full' })}
              >
                {user ? 'Select Advanced in workspace' : advanced.cta}
                <ArrowRight className="size-4" />
              </Link>

              <ul className="mt-6 space-y-3">
                {advanced.features.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 text-[13px] font-medium">
                    <BadgeCheck
                      className="mt-0.5 size-[18px] shrink-0 fill-ink text-white"
                      strokeWidth={1.6}
                      aria-hidden="true"
                    />
                    <span className="text-ink">{benefit}</span>
                  </li>
                ))}
              </ul>

              <p className="mt-auto flex items-start gap-1.5 pt-6 text-[9.5px] leading-relaxed text-subtle">
                <Info className="mt-0.5 size-3 shrink-0" />
                Includes AI Business Copilot diagnostics and Custom Domain DNS configuration tools.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center justify-center gap-3 rounded-[20px] bg-[#f4f4f5] px-5 py-4 sm:flex-row sm:gap-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[11px] font-semibold shadow-[0_1px_0_rgba(9,9,11,0.04)]">
            <ShieldCheck className="size-4 text-emerald-600" strokeWidth={1.8} />
            Transparent billing
          </span>
          <p className="text-center text-[12px] text-muted sm:text-left">
            Starter ($199/yr) and Advanced ($999/yr) are annual plans — no monthly surprises or
            simulated charges.
          </p>
          <span className="hidden items-center gap-2 text-[10px] font-semibold text-subtle sm:flex">
            <Sparkles className="size-3.5 text-brand" />
            USD Annual
          </span>
        </div>
      </Reveal>

      <Reveal className="mx-auto mt-8 max-w-[960px]" delay={120}>
        <div className="overflow-hidden rounded-[22px] border border-line bg-white">
          <div className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div>
              <h3 className="text-[14px] font-semibold">Compare the plans</h3>
              <p className="mt-0.5 text-[10px] text-subtle">
                Final entitlements follow the subscription configuration in your deployment.
              </p>
            </div>
            <Link
              to={user ? '/dashboard?tab=billing' : '/signup?next=/dashboard'}
              className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-muted hover:text-ink"
            >
              {user ? 'Manage workspace plan' : 'Start with an account'}{' '}
              <ArrowRight className="size-3" />
            </Link>
          </div>
          <div className="divide-y divide-line">
            <div className="grid grid-cols-[1fr_92px_92px] items-center px-5 py-2.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-subtle sm:px-6">
              <span>Feature</span>
              <span className="text-center">Starter</span>
              <span className="text-center">Advanced</span>
            </div>
            {PLAN_COMPARISON.map((row) => (
              <div
                key={row.label}
                className="grid grid-cols-[1fr_92px_92px] items-center px-5 py-3 text-[11px] sm:px-6"
              >
                <span className="text-muted">{row.label}</span>
                <span className="flex justify-center text-center text-[9.5px] font-medium text-muted">
                  {row.starter === true ? (
                    <Check className="size-3.5 text-brand" />
                  ) : row.starter === false ? (
                    <Minus className="size-3.5 text-zinc-300" />
                  ) : (
                    row.starter
                  )}
                </span>
                <span className="flex justify-center text-center text-[9.5px] font-medium text-ink">
                  {row.advanced === true ? (
                    <Check className="size-3.5 text-brand" />
                  ) : row.advanced === false ? (
                    <Minus className="size-3.5 text-zinc-300" />
                  ) : (
                    row.advanced
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  )
}
