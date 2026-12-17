import {
  ArrowRight,
  BadgeCheck,
  Cable,
  Check,
  Globe2,
  Link2,
  LockKeyhole,
  Search,
  Server,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { Button } from '@/components/ui/Button'
import { buttonStyles } from '@/lib/buttonStyles'
import { usePageTitle } from '@/hooks/usePageTitle'

const steps = [
  {
    title: 'Add the domain',
    copy: 'Choose a domain for a published startup. Ownership is checked before anything is attached.',
  },
  {
    title: 'Point DNS',
    copy: 'Your DNS provider receives the exact records issued by the domain service. This preview does not invent record values.',
  },
  {
    title: 'Verify ownership',
    copy: 'Ellipse only marks a domain verified after a real DNS check succeeds. There is no manual “mark verified” state.',
  },
  {
    title: 'Issue TLS',
    copy: 'Certificates are provisioned only after verification. This preview never reports a live certificate it did not obtain.',
  },
]

const boundaries = [
  { icon: Cable, label: 'Registrar or DNS provider API' },
  { icon: Server, label: 'Verification worker and scheduled checks' },
  { icon: LockKeyhole, label: 'Certificate issuance and renewal' },
  { icon: BadgeCheck, label: 'Advanced-plan entitlement enforcement' },
]

export default function DomainsPage() {
  usePageTitle('Custom domains')
  const reduced = useReducedMotion()
  const [domain, setDomain] = useState('')

  const checkDomain = (event: FormEvent) => {
    event.preventDefault()
    toast.info('Domain search is not connected yet.', {
      description:
        'No registrar lookup was made, no domain was reserved, and no charge was created.',
    })
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader variant="app" />
      <main className="container-page py-10 sm:py-14">
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            <Globe2 className="size-3 text-brand" />
            Custom domains preview
          </span>
          <h1 className="mt-5 text-balance text-[40px] font-semibold leading-[1.03] tracking-[-0.05em] sm:text-[56px]">
            A home of your own.
          </h1>
          <p className="mt-4 max-w-2xl text-pretty text-[14px] leading-[1.8] text-muted sm:text-[15px]">
            Custom domains are planned for the Advanced plan. This surface shows the intended
            connection and verification flow; no registrar, DNS check, or certificate service is
            connected on this deployment.
          </p>
          <div className="mt-5 inline-flex flex-wrap items-center gap-2 rounded-full border border-amber-200 bg-amber-50 px-3.5 py-2 text-[10px] font-semibold text-amber-900">
            <span className="size-1.5 rounded-full bg-amber-500" />
            Preview only · nothing is registered or charged
          </div>
        </motion.div>

        <div className="mt-10 grid items-start gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="rounded-[22px] border border-line bg-white p-5 sm:p-6">
              <h2 className="text-[13px] font-semibold">Connect a domain</h2>
              <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                Search is shown as an interface preview. A real lookup requires a registrar
                integration and should only run after you confirm the provider.
              </p>
              <form onSubmit={checkDomain} className="mt-4 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 size-3.5 -translate-y-1/2 text-subtle" />
                  <label htmlFor="domain-search" className="sr-only">
                    Search for a domain
                  </label>
                  <input
                    id="domain-search"
                    value={domain}
                    onChange={(event) => setDomain(event.target.value)}
                    placeholder="yourstartup.com"
                    className="h-11 w-full rounded-full border border-line bg-white pl-10 pr-3.5 text-[12px] text-ink outline-none transition-colors placeholder:text-subtle focus:border-zinc-300"
                  />
                </div>
                <Button type="submit" variant="secondary" className="h-11 shrink-0">
                  Check availability
                </Button>
              </form>
              <p className="mt-2.5 text-[9px] leading-relaxed text-subtle">
                No lookup will run. Nothing entered here leaves your browser.
              </p>
            </div>

            <div className="rounded-[22px] border border-dashed border-line bg-panel/40 p-5 text-center sm:p-6">
              <span className="mx-auto grid size-10 place-items-center rounded-full bg-white shadow-sm">
                <Globe2 className="size-4 text-subtle" />
              </span>
              <p className="mt-3 text-[12px] font-semibold">No domains connected</p>
              <p className="mx-auto mt-1 max-w-sm text-[10px] leading-relaxed text-muted">
                When the integration ships, connected domains, verification status, and certificate
                expiry will appear here. Until then, Ellipse will not report a domain as verified.
              </p>
            </div>

            <div className="rounded-[22px] border border-line bg-white p-5 sm:p-6">
              <h2 className="text-[13px] font-semibold">What is not connected</h2>
              <div className="mt-3 space-y-2.5">
                {boundaries.map((item) => (
                  <div key={item.label} className="flex items-start gap-2.5">
                    <span className="grid size-6 shrink-0 place-items-center rounded-[7px] bg-panel">
                      <item.icon className="size-3 text-subtle" strokeWidth={1.8} />
                    </span>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{item.label}</p>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[9px] leading-relaxed text-subtle">
                These are integration boundaries, not features that currently work. The Advanced
                plan lists custom domains as planned until they ship.
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="overflow-hidden rounded-[24px] border border-line bg-white shadow-[0_30px_80px_-55px_rgba(9,9,11,0.45)]">
              <div className="flex items-center gap-2 border-b border-line bg-[#fafafa] px-4 py-2.5">
                <span className="flex gap-1" aria-hidden="true">
                  <span className="size-2 rounded-full bg-zinc-300" />
                  <span className="size-2 rounded-full bg-zinc-300" />
                  <span className="size-2 rounded-full bg-zinc-300" />
                </span>
                <div className="mx-auto flex w-full max-w-[280px] items-center justify-center gap-1.5 rounded-full border border-line bg-white px-3 py-1 text-[9px] font-medium text-muted">
                  <LockKeyhole className="size-2.5 text-emerald-600" />
                  atlasfreight.com
                </div>
                <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[8px] font-semibold text-brand">
                  Illustration
                </span>
              </div>

              <div className="relative overflow-hidden bg-zinc-900 p-6">
                <div className="absolute inset-0 bg-linear-to-br from-emerald-500 via-teal-600 to-sky-700" />
                <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/20 to-transparent" />
                <div className="relative flex min-h-[190px] flex-col justify-end">
                  <span className="grid size-11 place-items-center rounded-[12px] border border-white/25 bg-white font-display text-lg font-bold text-ink shadow-lg">
                    A
                  </span>
                  <h3 className="mt-3 text-[24px] font-semibold tracking-[-0.04em] text-white">
                    Atlas Freight
                  </h3>
                  <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-white/75">
                    Carbon-aware routing for regional fleets.
                  </p>
                  <div className="mt-4 flex items-center gap-5 text-[9px] text-white/70">
                    <span>
                      <strong className="text-[12px] font-semibold text-white">$300K</strong> raised
                    </span>
                    <span>
                      <strong className="text-[12px] font-semibold text-white">1</strong> backer
                    </span>
                    <span>
                      <strong className="text-[12px] font-semibold text-white">9%</strong> to goal
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 bg-white px-4 py-3">
                <p className="text-[9px] leading-relaxed text-subtle">
                  Illustrative profile preview. This domain is not registered, verified, or served by
                  Ellipse.
                </p>
                <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[8px] font-semibold text-subtle">
                  Preview
                </span>
              </div>
            </div>

            <div className="rounded-[22px] border border-line bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-brand" />
                <h2 className="text-[13px] font-semibold">How verification will work</h2>
              </div>
              <ol className="mt-4 space-y-4">
                {steps.map((step, index) => (
                  <li key={step.title} className="flex gap-3">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-[9px] font-semibold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold">{step.title}</p>
                      <p className="mt-0.5 text-[10px] leading-relaxed text-muted">{step.copy}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex items-start gap-2 rounded-[12px] bg-panel px-3 py-2.5">
                <Check className="mt-0.5 size-3.5 shrink-0 text-brand" />
                <p className="text-[9.5px] leading-relaxed text-subtle">
                  The product rule is simple: never show “verified” without a successful live check.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-line bg-panel/50 px-4 py-3.5">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-brand" />
                <p className="max-w-xs text-[10px] leading-relaxed text-muted">
                  Custom domain support is positioned in the Advanced plan and ships only when the
                  integration is live.
                </p>
              </div>
              <Link to="/#pricing" className={buttonStyles({ variant: 'secondary', size: 'sm' })}>
                View plans <ArrowRight className="size-3" />
              </Link>
            </div>

            <div className="flex items-center gap-2 text-[10px] text-subtle">
              <Link2 className="size-3.5" />
              <Link to="/explore" className="font-medium hover:text-ink">
                Explore live startup pages
              </Link>
            </div>
          </motion.div>
        </div>
      </main>
      <SiteFooter ticker={false} />
    </div>
  )
}
