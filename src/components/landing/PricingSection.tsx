import { BadgeCheck, CreditCard, ShieldCheck, Sparkles, Zap } from 'lucide-react'
import team from '@/assets/people/team.jpg'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'

const benefits = ['Optimized Performance', 'Seamless Collaboration', 'Lightning-Fast Page Building']

function PlanBenefits() {
  return (
    <ul className="mt-6 space-y-3">
      {benefits.map((benefit) => (
        <li key={benefit} className="flex items-center gap-2.5 text-[13px] font-medium">
          <BadgeCheck className="size-[18px] fill-ink text-white" strokeWidth={1.6} aria-hidden="true" />
          {benefit}
        </li>
      ))}
    </ul>
  )
}

export function PricingSection() {
  return (
    <section id="pricing" className="container-page scroll-mt-28 pt-28 sm:pt-36">
      <Reveal className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <span className="font-display text-xl font-semibold">$</span>
        </span>
        <h2 className="mt-6 max-w-2xl text-[34px] font-semibold leading-[1.08] sm:text-[44px] lg:text-[50px]">
          Stay in Control with Seamless Access
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Work faster and smarter with an interface built for focus, speed, and flexibility
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {[
            { icon: BadgeCheck, label: '7 Days free trial' },
            { icon: CreditCard, label: 'No credit card' },
            { icon: Zap, label: 'Premium Support' },
          ].map((item) => (
            <span
              key={item.label}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-[11px] font-medium"
            >
              <item.icon className="size-4" strokeWidth={1.8} aria-hidden="true" />
              {item.label}
            </span>
          ))}
        </div>
      </Reveal>

      <Reveal className="mx-auto mt-10 max-w-[960px]" delay={80}>
        <div className="grid items-stretch gap-5 sm:grid-cols-2">
          <div className="flex flex-col rounded-[25px] bg-[#f4f4f5] p-3">
            <div className="flex h-[65px] items-center px-4">
              <span className="text-lg font-semibold">Basic</span>
            </div>
            <div className="flex flex-1 flex-col rounded-[20px] bg-white p-6 sm:p-7">
              <div>
                <div className="flex items-end gap-1.5">
                  <span className="font-display text-[44px] font-semibold leading-none tracking-[-0.05em]">
                    Free
                  </span>
                </div>
                <p className="mt-1 text-[12px] font-medium text-muted">/month</p>
                <p className="mt-1 text-[12px] text-subtle">Use for free forever</p>
              </div>
              <Button
                variant="subtle"
                className="mt-6 w-full bg-[#e4e4e7] text-ink hover:bg-[#d9d9de]"
              >
                Download for free
              </Button>
              <PlanBenefits />
            </div>
          </div>

          <div className="relative flex flex-col overflow-hidden rounded-[25px] bg-[#0b1f3a] p-3 ring-2 ring-ink">
            <img
              src={team}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 size-full object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-linear-to-r from-[#0a2144] via-[#0a2144]/70 to-[#102b50]/30" />
            <div className="relative flex h-[65px] items-center justify-between px-4">
              <span className="text-lg font-semibold text-white">Premium</span>
              <span className="rounded-full bg-white px-3 py-1.5 text-[10px] font-semibold text-ink">
                Recommended
              </span>
            </div>
            <div className="relative flex flex-1 flex-col rounded-[20px] bg-white p-6 sm:p-7">
              <div>
                <span className="font-display text-[44px] font-semibold leading-none tracking-[-0.05em]">
                  $159
                </span>
                <p className="mt-1 text-[12px] font-medium text-muted">/month</p>
                <p className="mt-1 text-[12px] text-subtle">Billed annually $1,908</p>
              </div>
              <Button className="mt-6 w-full">Get Started Now</Button>
              <PlanBenefits />
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-col items-center justify-center gap-3 rounded-[20px] bg-[#f4f4f5] px-5 py-4 sm:flex-row sm:gap-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[11px] font-semibold shadow-[0_1px_0_rgba(9,9,11,0.04)]">
            <ShieldCheck className="size-4 text-emerald-600" strokeWidth={1.8} />
            Secure payment
          </span>
          <p className="text-center text-[12px] text-muted sm:text-left">
            Payments are securely handled by the most popular payment methods
          </p>
          <span className="hidden items-center gap-3 text-[11px] font-semibold text-subtle sm:flex">
            <span>VISA</span>
            <span className="flex items-center gap-0.5" aria-label="Mastercard">
              <span className="size-3 rounded-full bg-[#eb001b]" />
              <span className="-ml-1.5 size-3 rounded-full bg-[#f79e1b]" />
            </span>
            <span>AMEX</span>
            <span>PayPal</span>
          </span>
        </div>
      </Reveal>

      <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-subtle">
        <Sparkles className="size-3.5" />
        Every plan includes a 7 day free trial. Cancel anytime.
      </div>
    </section>
  )
}
