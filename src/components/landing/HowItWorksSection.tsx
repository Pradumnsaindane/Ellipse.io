import { ArrowRight, Check, CircleDollarSign, Compass, Rocket } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductPreview, type PreviewVariant } from '@/components/showcase/ProductPreview'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'

const steps: Array<{
  icon: typeof Rocket
  title: string
  copy: string
  detail: string[]
  variant: PreviewVariant
}> = [
  {
    icon: Rocket,
    title: 'Publish the startup',
    copy: 'Tell the story once: the problem, the product, the traction, and the round.',
    detail: ['Rich profile and cover media', 'Business model and traction fields', 'Draft privately, publish when ready'],
    variant: 'overview',
  },
  {
    icon: Compass,
    title: 'Get discovered',
    copy: 'Founders, investors, and operators find you through search, filters, and the ecosystem.',
    detail: ['Industry and stage discovery', 'Investor-ready context', 'Direct help requests, not cold DMs'],
    variant: 'investors',
  },
  {
    icon: CircleDollarSign,
    title: 'Grow with momentum',
    copy: 'Track commitments, answer help requests, and understand what is moving the business.',
    detail: ['Live funding progress', 'Backer and help-request activity', 'Workspace signals for the next move'],
    variant: 'funding',
  },
]

export function HowItWorksSection() {
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const step = steps[active]

  return (
    <section id="how-it-works" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="max-w-2xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
          <span className="size-1.5 rounded-full bg-brand" />
          How Ellipse works
        </span>
        <h2 className="mt-4 text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[46px]">
          Turning Complex Growth Into Clear, Scalable Momentum
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Three steps, one connected workspace. Choose a step to see the product surface behind it.
        </p>
      </Reveal>

      <div className="mt-10 grid items-start gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:gap-10">
        <div className="space-y-2.5">
          {steps.map((item, index) => {
            const selected = index === active
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => setActive(index)}
                aria-pressed={selected}
                className={cn(
                  'group flex w-full items-start gap-3.5 rounded-[18px] border p-4 text-left transition-all duration-300 sm:p-5',
                  selected
                    ? 'border-ink bg-ink text-white shadow-[0_24px_50px_-32px_rgba(9,9,11,0.55)]'
                    : 'border-line bg-white text-ink hover:border-zinc-300 hover:bg-panel/50',
                )}
              >
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-full text-[11px] font-semibold transition-colors',
                    selected ? 'bg-white text-ink' : 'bg-panel text-muted',
                  )}
                >
                  {selected ? <Check className="size-4" /> : String(index + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <item.icon className={cn('size-4', selected ? 'text-white/70' : 'text-brand')} />
                    <span className="text-[14px] font-semibold">{item.title}</span>
                  </span>
                  <span
                    className={cn(
                      'mt-1.5 block text-[12px] leading-relaxed',
                      selected ? 'text-white/65' : 'text-muted',
                    )}
                  >
                    {item.copy}
                  </span>
                  {selected ? (
                    <motion.span
                      initial={reduced ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-3 block space-y-1.5 overflow-hidden"
                    >
                      {item.detail.map((line) => (
                        <span key={line} className="flex items-center gap-2 text-[10px] text-white/60">
                          <Check className="size-3 text-emerald-400" />
                          {line}
                        </span>
                      ))}
                    </motion.span>
                  ) : null}
                </span>
              </button>
            )
          })}

          <div className="flex flex-wrap items-center gap-3 pt-3">
            <Link to="/signup?next=/publish" className={buttonStyles({ size: 'md' })}>
              Start your profile <ArrowRight className="size-4" />
            </Link>
            <Link to="/explore" className={buttonStyles({ variant: 'secondary', size: 'md' })}>
              See it in the wild
            </Link>
          </div>
        </div>

        <div className="relative">
          <div className="absolute inset-x-[10%] bottom-0 h-1/2 rounded-full bg-brand/10 blur-[70px]" />
          <div className="relative rounded-[26px] border border-line bg-[#f7f7f8] p-3 sm:p-5">
            <div className="mb-3 flex items-center justify-between px-1">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.13em] text-subtle">
                  Step {String(active + 1).padStart(2, '0')} · {step.title}
                </p>
                <p className="mt-0.5 text-[10px] text-muted">Illustrative product preview</p>
              </div>
              <span className="hidden items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-1 text-[9px] font-medium text-muted sm:flex">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Interactive
              </span>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={step.variant}
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -8 }}
                transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProductPreview variant={step.variant} />
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  )
}
