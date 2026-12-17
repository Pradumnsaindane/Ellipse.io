import { ArrowRight, BadgeCheck, Check, Info, Minus, ShieldCheck, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'
import { useAuth } from '@/lib/auth-context'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'
import { PLAN_COMPARISON, PLANS } from '@/lib/plans'

export function PricingSection() {
  const { user } = useAuth()

  return (
    <section id="pricing" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          <span className="size-1.5 rounded-full bg-brand" />
          Pricing
        </span>
        <h2 className="mt-4 max-w-2xl text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[46px]">
          Stay in Control with Seamless Startup Access
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Start with the essentials or add the deeper operating layer. Both plans are billed once a
          year — no monthly surprises.
        </p>
        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[10px] font-semibold text-muted">
          <BadgeCheck className="size-3.5 text-brand" />
          Annual billing · prices in USD
        </div>
      </Reveal>

      <div className="mx-auto mt-9 grid max-w-[980px] items-stretch gap-4 sm:grid-cols-2">
        {PLANS.map((plan, index) => {
          const targetHref = user
            ? `/dashboard?tab=billing&plan=${plan.id}`
            : `/signup?plan=${plan.id}&next=/dashboard`
          return (
            <Reveal key={plan.id} delay={index * 70}>
              <div
                className={cn(
                  'relative flex h-full flex-col overflow-hidden rounded-[26px] border p-2.5 transition-transform duration-300 hover:-translate-y-0.5',
                  plan.highlighted
                    ? 'border-ink bg-ink text-white shadow-[0_40px_80px_-50px_rgba(9,9,11,0.7)]'
                    : 'border-line bg-[#f4f4f5]',
                )}
              >
                {plan.highlighted ? (
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_8%,rgba(11,107,122,0.55),transparent_42%)]" />
                ) : null}
                <div className="relative flex items-center justify-between px-4 py-3">
                  <span className={cn('text-[15px] font-semibold', plan.highlighted && 'text-white')}>
                    {plan.name}
                  </span>
                  {plan.highlighted ? (
                    <span className="rounded-full bg-white px-3 py-1 text-[9px] font-semibold text-ink">
                      {plan.badge}
                    </span>
                  ) : (
                    <span className="rounded-full border border-line bg-white px-3 py-1 text-[9px] font-semibold text-muted">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="relative flex flex-1 flex-col rounded-[19px] bg-white p-6 text-ink sm:p-7">
                  <div className="flex items-end gap-1.5">
                    <span className="font-display text-[48px] font-semibold leading-none tracking-[-0.055em]">
                      ${plan.annualPrice}
                    </span>
                    <span className="pb-1 text-[12px] font-medium text-subtle">/year</span>
                  </div>
                  <p className="mt-1 text-[10px] font-medium text-subtle">
                    Equivalent to {plan.monthlyEquivalent}/mo, billed annually
                  </p>
                  <p className="mt-2.5 text-[11px] leading-relaxed text-muted">{plan.description}</p>

                  <Link
                    to={targetHref}
                    className={buttonStyles({
                      className: cn('mt-6 w-full', plan.highlighted && 'bg-ink text-white'),
                      variant: plan.highlighted ? 'primary' : 'secondary',
                    })}
                  >
                    {user ? `Select ${plan.name} in workspace` : plan.cta}
                    <ArrowRight className="size-4" />
                  </Link>

                  <ul className="mt-6 space-y-2.5">
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex items-start gap-2.5 text-[12px] leading-snug">
                        <BadgeCheck
                          className="mt-0.5 size-4 shrink-0 fill-ink text-white"
                          strokeWidth={1.6}
                          aria-hidden="true"
                        />
                        <span className="text-muted">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-auto pt-6">
                    <p className="flex items-start gap-1.5 text-[9px] leading-relaxed text-subtle">
                      <Info className="mt-0.5 size-3 shrink-0" />
                      Online subscription checkout is not connected on this deployment yet. Selecting
                      a plan configures your workspace preference without charging your card.
                    </p>
                  </div>
                </div>
              </div>
            </Reveal>
          )
        })}
      </div>

      <Reveal className="mx-auto mt-8 max-w-[980px]" delay={120}>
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
              {user ? 'Manage workspace plan' : 'Start with an account'} <ArrowRight className="size-3" />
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

      <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[10px] text-subtle">
        <span className="inline-flex items-center gap-1.5">
          <ShieldCheck className="size-3.5 text-emerald-600" />
          Secure account and data handling
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="size-3.5 text-brand" />
          Switch workspace tiers anytime
        </span>
        <span>Prices are annual, not monthly.</span>
      </div>
    </section>
  )
}
