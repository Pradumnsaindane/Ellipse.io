import { ArrowRight, BarChart3, LayoutDashboard, Sparkles, Users } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ProductPreview, type PreviewVariant } from '@/components/showcase/ProductPreview'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'

const tabs: Array<{
  id: string
  label: string
  icon: typeof LayoutDashboard
  variant: PreviewVariant
  title: string
  copy: string
  points: string[]
}> = [
  {
    id: 'founder',
    label: 'Founder view',
    icon: LayoutDashboard,
    variant: 'overview',
    title: 'A calm command center for the whole startup.',
    copy: 'Funding, backers, help requests, and the next milestone in one place — so you can spend less time stitching updates together.',
    points: ['Live funding progress', 'Backer and help activity', 'Next milestone signals'],
  },
  {
    id: 'growth',
    label: 'Growth',
    icon: BarChart3,
    variant: 'growth',
    title: 'See the numbers behind the story.',
    copy: 'Revenue, acquisition, and activation trends that make the next decision obvious — not another spreadsheet to maintain.',
    points: ['Revenue momentum', 'Acquisition mix', 'Cohort activation'],
  },
  {
    id: 'investors',
    label: 'Investor flow',
    icon: Users,
    variant: 'investors',
    title: 'Follow conviction, not just a list.',
    copy: 'Understand each team in context, keep conversations moving, and know where every commitment stands.',
    points: ['Deal-flow context', 'Diligence progress', 'Warm introductions'],
  },
  {
    id: 'copilot',
    label: 'Copilot',
    icon: Sparkles,
    variant: 'copilot',
    title: 'A second brain for the next move.',
    copy: 'Workspace-aware signals point to the highest-leverage action. No generic advice, no new dashboard to learn.',
    points: ['Milestone prompts', 'Investor follow-ups', 'Forecast previews'],
  },
]

export function ProductTourSection() {
  const [active, setActive] = useState(0)
  const reduced = useReducedMotion()
  const tab = tabs[active]

  return (
    <section id="product" className="scroll-mt-28 pt-24 sm:pt-32">
      <div className="container-page">
        <Reveal className="flex flex-col items-center text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            <span className="size-1.5 rounded-full bg-brand" />
            The product
          </span>
          <h2 className="mt-4 max-w-3xl text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[46px]">
            One workspace. Every side of the journey.
          </h2>
          <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
            Switch between the surfaces that matter. Each one is connected to the same startup
            record and the same people.
          </p>
        </Reveal>

        <Reveal className="mt-9" delay={60}>
          <div className="no-scrollbar flex items-center justify-center gap-1.5 overflow-x-auto">
            {tabs.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active === index}
                onClick={() => setActive(index)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-[11px] font-semibold transition-all duration-300',
                  active === index
                    ? 'border-ink bg-ink text-white shadow-[0_10px_24px_-16px_rgba(9,9,11,0.7)]'
                    : 'border-line bg-white text-muted hover:border-zinc-300 hover:text-ink',
                )}
              >
                <item.icon className="size-3.5" />
                {item.label}
              </button>
            ))}
          </div>
        </Reveal>

        <Reveal className="mt-6" delay={100}>
          <div className="overflow-hidden rounded-[28px] border border-line bg-[#f7f7f8]">
            <div className="grid gap-0 lg:grid-cols-[0.78fr_1.22fr]">
              <div className="flex flex-col justify-between p-6 sm:p-9 lg:p-10">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={tab.id}
                    initial={reduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  >
                    <span className="grid size-11 place-items-center rounded-[13px] border border-line bg-white text-ink shadow-[0_2px_10px_-6px_rgba(9,9,11,0.2)]">
                      <tab.icon className="size-[18px]" strokeWidth={1.7} />
                    </span>
                    <h3 className="mt-5 max-w-[340px] text-[24px] font-semibold leading-[1.12] tracking-[-0.035em] sm:text-[28px]">
                      {tab.title}
                    </h3>
                    <p className="mt-3 max-w-[360px] text-[13px] leading-[1.8] text-muted">
                      {tab.copy}
                    </p>
                    <ul className="mt-5 space-y-2">
                      {tab.points.map((point) => (
                        <li key={point} className="flex items-center gap-2 text-[11px] font-medium text-ink">
                          <span className="grid size-4 place-items-center rounded-full bg-brand-soft text-brand">
                            <span className="size-1.5 rounded-full bg-brand" />
                          </span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-7 flex flex-wrap gap-2.5">
                  <Link
                    to="/dashboard"
                    className={buttonStyles({ size: 'sm', className: 'h-10' })}
                  >
                    Open the workspace <ArrowRight className="size-3.5" />
                  </Link>
                  <Link
                    to="/explore"
                    className={buttonStyles({ variant: 'secondary', size: 'sm', className: 'h-10' })}
                  >
                    Browse startups
                  </Link>
                </div>
              </div>

              <div className="relative flex items-center justify-center border-t border-line bg-[radial-gradient(ellipse_at_60%_20%,#ffffff,#f1f2f3)] p-4 sm:p-7 lg:border-l lg:border-t-0 lg:p-9">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={tab.variant}
                    initial={reduced ? false : { opacity: 0, y: 12, scale: 0.99 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, y: -10, scale: 0.99 }}
                    transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                    className="w-full max-w-[620px]"
                  >
                    <ProductPreview variant={tab.variant} />
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  )
}
