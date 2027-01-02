import { ArrowUpRight, BarChart3, Compass, Rocket, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'

const highlights = [
  { icon: Rocket, label: 'Founder workspace', detail: 'Publish with confidence' },
  { icon: Compass, label: 'Investor network', detail: 'Find the right people' },
  { icon: BarChart3, label: 'Growth signals', detail: 'See what is moving' },
]

export function TrustStripSection() {
  return (
    <section aria-label="What Ellipse brings together" className="container-page pt-8 sm:pt-10">
      <Reveal>
        <div className="grid gap-6 rounded-[22px] border border-line/80 bg-white px-5 py-5 shadow-[0_18px_50px_-42px_rgba(9,9,11,0.28)] sm:px-7 lg:grid-cols-[0.85fr_1.7fr] lg:items-center lg:gap-10 lg:px-9">
          <div className="flex items-start gap-3.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-[14px] bg-panel text-ink">
              <ShieldCheck className="size-5" strokeWidth={1.7} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-subtle">
                The Ellipse ecosystem
              </p>
              <p className="mt-1 text-[14px] font-semibold leading-snug tracking-[-0.02em] text-ink sm:text-[15px]">
                One workspace for the full startup journey.
              </p>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-3 sm:gap-3">
            {highlights.map(({ icon: Icon, label, detail }) => (
              <Link
                key={label}
                to={label === 'Investor network' ? '/explore' : label === 'Growth signals' ? '/dashboard?tab=analytics' : '/publish'}
                className="group flex min-w-0 items-center gap-3 rounded-[15px] border border-line/70 bg-[#fafafa] px-3.5 py-3 transition-colors hover:border-line hover:bg-panel sm:flex-col sm:items-start sm:gap-2.5 sm:px-4 sm:py-3.5"
              >
                <Icon className="size-4 shrink-0 text-brand" strokeWidth={1.8} aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[11px] font-semibold text-ink">{label}</span>
                  <span className="mt-0.5 block truncate text-[10px] text-subtle">{detail}</span>
                </span>
                <ArrowUpRight className="size-3.5 shrink-0 text-subtle transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 sm:hidden" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </Reveal>
    </section>
  )
}
