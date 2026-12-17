import { ArrowRight, BadgeCheck, Rocket, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'

export function CtaSection() {
  return (
    <section className="container-page pt-24 sm:pt-32">
      <Reveal>
        <div className="relative overflow-hidden rounded-[24px] bg-[#0878c9] px-6 py-12 text-left text-white sm:px-10 sm:py-16 lg:px-14 lg:py-16">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_82%_55%,rgba(255,255,255,0.14),transparent_28%),linear-gradient(135deg,rgba(7,81,92,0.12),transparent_55%)]" />
          <div className="pointer-events-none absolute -right-16 top-1/2 h-72 w-72 -translate-y-1/2 rounded-full border border-white/10" />
          <div className="relative max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65">
              <Rocket className="size-3 text-accent" />
              Join the ecosystem
            </span>
            <h2 className="mt-6 text-balance font-display text-[36px] font-semibold leading-[1.04] tracking-[-0.05em] text-white sm:text-[52px]">
              Take Control with an Ecosystem That Just Works
            </h2>
            <p className="mx-auto mt-4 max-w-lg text-pretty text-[13px] leading-[1.8] text-white/60 sm:text-[14px]">
              Publish the startup, meet the people who can move it forward, and finally see the
              whole journey in one calm place.
            </p>
            <div className="mt-8 flex flex-col items-start justify-start gap-2.5 sm:flex-row">
              <Link
                to="/signup?next=/publish"
                className={buttonStyles({
                  size: 'lg',
                  className: 'w-full bg-white text-ink hover:bg-white/90 sm:w-auto',
                })}
              >
                Publish your startup
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/explore"
                className={buttonStyles({
                  size: 'lg',
                  className:
                    'w-full border border-white/20 bg-white/[0.06] text-white hover:bg-white/[0.12] sm:w-auto',
                  variant: 'secondary',
                })}
              >
                Explore the ecosystem
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center justify-start gap-x-5 gap-y-2 text-[10px] text-white/70">
              <span className="inline-flex items-center gap-1.5">
                <BadgeCheck className="size-3.5 text-emerald-400" />
                Free to explore
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="size-3.5 text-white/50" />
                Founders, investors, and operators
              </span>
              <span>No credit card to join</span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
