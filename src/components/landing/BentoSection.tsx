import {
  Activity,
  Atom,
  BarChart3,
  Bot,
  BrainCircuit,
  ChevronRight,
  Compass,
  Cpu,
  Globe2,
  HeartPulse,
  Layers,
  Leaf,
  MonitorSmartphone,
  Package,
  Pause,
  Play,
  Rocket,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  WalletCards,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import type { LucideIcon } from 'lucide-react'
import gsap from 'gsap'
import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import br from '@/assets/flags/br.png'
import ch from '@/assets/flags/ch.png'
import de from '@/assets/flags/de.png'
import fr from '@/assets/flags/fr.png'
import gb from '@/assets/flags/gb.png'
import us from '@/assets/flags/us.png'
import verifyPhoto from '@/assets/people/woman-1.jpg'
import { Modal } from '@/components/ui/Modal'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[25px] border border-line/70 bg-[#f4f4f5] p-6 sm:p-7 lg:p-8 ${className}`}
    >
      {children}
    </div>
  )
}

function FeatureIcon({
  icon: Icon,
  responsive = false,
}: {
  icon: LucideIcon
  responsive?: boolean
}) {
  return (
    <span
      className={`grid place-items-center border border-line bg-white text-ink shadow-[0_2px_10px_-6px_rgba(9,9,11,0.25)] transition-[width,height,border-radius] duration-300 ${
        responsive
          ? 'size-[clamp(2.5rem,4vw,3rem)] rounded-[clamp(12px,1.2vw,16px)]'
          : 'size-11 rounded-[13px]'
      }`}
    >
      <Icon
        className={responsive ? 'size-[clamp(1rem,1.7vw,1.25rem)]' : 'size-[18px]'}
        strokeWidth={1.7}
        aria-hidden="true"
      />
    </span>
  )
}

function TinyCta({ label, to }: { label: string; to: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink transition-colors hover:bg-panel"
    >
      {label}
      <ChevronRight className="size-3" />
    </Link>
  )
}

const integrations: Array<{ icon: LucideIcon; label: string; faded?: boolean }> = [
  { icon: Rocket, label: 'Startups' },
  { icon: BarChart3, label: 'Analytics' },
  { icon: WalletCards, label: 'Funding' },
  { icon: Compass, label: 'Explore' },
  { icon: Sparkles, label: 'Copilot' },
  { icon: ShieldCheck, label: 'Verification' },
  { icon: Globe2, label: 'Domains' },
  { icon: Layers, label: 'Decks' },
  { icon: Activity, label: 'Telemetry' },
  { icon: Package, label: 'API', faded: true },
  { icon: Bot, label: 'Signals', faded: true },
  { icon: Cpu, label: 'Workflows', faded: true },
]

const categories = [
  { icon: BrainCircuit, label: 'AI & ML', color: 'bg-teal-100 text-teal-700' },
  { icon: Layers, label: 'SaaS', color: 'bg-blue-100 text-blue-600' },
  { icon: WalletCards, label: 'Fintech', color: 'bg-amber-100 text-amber-700' },
  { icon: HeartPulse, label: 'Health', color: 'bg-rose-100 text-rose-600' },
  { icon: Leaf, label: 'Climate', color: 'bg-lime-100 text-lime-700' },
  { icon: ShoppingBag, label: 'Commerce', color: 'bg-orange-100 text-orange-600' },
  { icon: Bot, label: 'Robotics', color: 'bg-indigo-100 text-indigo-600' },
  { icon: Compass, label: 'Logistics', color: 'bg-cyan-100 text-cyan-700' },
]

export function BentoSection() {
  const reduced = useReducedMotion()
  const [reportOpen, setReportOpen] = useState(false)
  const [reportPlaying, setReportPlaying] = useState(true)
  const reportPreviewRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const preview = reportPreviewRef.current
    if (!preview || !reportPlaying || reduced) return

    const bars = preview.querySelectorAll<HTMLElement>('[data-report-bar]')
    const timeline = gsap.timeline({ repeat: -1, repeatDelay: 0.24, yoyo: true })
    timeline.to(
      bars,
      {
        scaleY: () => gsap.utils.random(0.78, 1.12),
        duration: 0.7,
        ease: 'sine.inOut',
        stagger: { each: 0.08, from: 'random' },
      },
      0,
    )
    timeline.to(
      preview.querySelector('[data-report-sheen]'),
      { xPercent: 180, duration: 2.1, ease: 'sine.inOut' },
      0,
    )

    return () => {
      timeline.kill()
    }
  }, [reduced, reportPlaying])

  return (
    <section id="features" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.25)]">
          <Globe2 className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-balance text-[34px] font-semibold leading-[1.1] tracking-[-0.045em] sm:text-[44px] lg:text-[50px]">
          Achieve More with Effortless Organization
        </h2>
        <p className="mt-4 max-w-lg text-pretty text-[14px] leading-relaxed text-muted sm:text-[15px]">
          Work faster and smarter with an operating workspace built for startup focus, speed, and
          clarity.
        </p>
      </Reveal>

      <Reveal className="mt-12" delay={80}>
        <div className="grid gap-5 lg:grid-cols-12 lg:grid-rows-[430px_360px_330px]">
          <Card className="group flex flex-col items-center text-center lg:col-span-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <span className="absolute right-6 top-6 rounded-full bg-ink px-3 py-1.5 text-[10px] font-semibold text-white">
              Popular
            </span>
            <div className="mt-3 flex flex-col items-center">
              <FeatureIcon icon={MonitorSmartphone} responsive />
              <h3 className="mt-5 text-lg font-semibold">Founder Workspace</h3>
              <p className="mt-2 max-w-[260px] text-[13px] leading-relaxed text-muted">
                Verified founder accounts, private drafts, and secure workspace publishing controls.
              </p>
              <span className="mt-4">
                <TinyCta label="Publish Startup" to="/publish" />
              </span>
            </div>

            <div className="relative mt-5 w-full overflow-hidden sm:mt-7 lg:flex-1">
              <motion.div
                whileHover={reduced ? undefined : { y: -6 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="mx-auto w-[82%] max-w-[240px] overflow-hidden rounded-t-[24px] border-[5px] border-b-0 border-zinc-900 bg-white shadow-2xl sm:w-[86%] sm:max-w-[270px] sm:rounded-t-[28px]"
              >
                <div className="relative h-28 overflow-hidden bg-zinc-900 sm:h-36">
                  <img
                    src={verifyPhoto}
                    alt="Founder verification on Ellipse"
                    loading="lazy"
                    className="size-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/35 to-black/15" />
                  <div className="absolute bottom-3 left-4 right-4 text-left text-white">
                    <p className="font-display text-[15px] font-semibold leading-tight">
                      Confirm It&rsquo;s Really You.
                    </p>
                    <p className="mt-0.5 text-[8.5px] text-white/75">
                      Verify your founder address to publish live.
                    </p>
                  </div>
                </div>
                <div className="bg-white p-4">
                  <div className="grid grid-cols-4 gap-2">
                    {['5', '6', '2', '9'].map((digit, index) => (
                      <span
                        key={index}
                        className="grid aspect-square place-items-center rounded-[10px] border border-line bg-panel font-display text-[15px] font-semibold text-ink"
                      >
                        {digit}
                      </span>
                    ))}
                  </div>
                  <p className="mt-3 text-[8.5px] text-subtle">Email verification · Single-use token</p>
                  <div className="mt-3 rounded-full bg-ink py-2 text-center text-[9.5px] font-semibold text-white">
                    Verify &amp; Publish
                  </div>
                </div>
              </motion.div>
            </div>
          </Card>

          <Card className="group lg:col-span-8 lg:col-start-5 lg:row-start-1">
            <div className="flex h-full flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="max-w-[270px]">
                <FeatureIcon icon={Atom} />
                <h3 className="mt-5 text-lg font-semibold">Ecosystem Hub</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  Connect startup profiles, funding rounds, help offers, and analytics in one
                  unified network.
                </p>
                <span className="mt-4 inline-block">
                  <TinyCta label="Explore Network" to="/explore" />
                </span>
              </div>

              <div
                data-gsap-stagger
                className="grid w-full max-w-[228px] grid-cols-3 gap-2.5 self-center sm:w-auto sm:gap-3"
              >
                {integrations.map((item) => (
                  <span
                    key={item.label}
                    title={item.label}
                    className={`grid size-10 place-items-center rounded-[14px] border border-line bg-white shadow-[0_1px_4px_rgba(9,9,11,0.04)] transition-transform duration-200 hover:-translate-y-0.5 sm:size-12 ${
                      item.faded ? 'opacity-35' : ''
                    }`}
                  >
                    <item.icon className="size-[17px] sm:size-[18px]" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                ))}
              </div>
            </div>
          </Card>

          <Card className="group lg:col-span-4 lg:col-start-5 lg:row-start-2">
            <span className="absolute right-6 top-6 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold">
              New
            </span>
            <div className="grid w-fit grid-cols-3 gap-2">
              {[fr, de, us, gb, br, ch].map((flag, index) => (
                <img
                  key={index}
                  src={flag}
                  alt=""
                  aria-hidden="true"
                  className="h-[22px] w-[31px] rounded-[3px] object-cover ring-1 ring-black/5"
                />
              ))}
            </div>
            <h3 className="mt-6 text-lg font-semibold">Global Rounds</h3>
            <p className="mt-2 max-w-[280px] text-[13px] leading-relaxed text-muted">
              Raise in USD, EUR, GBP, or INR and share startup milestones with backers everywhere.
            </p>
          </Card>

          <Card className="group flex flex-col lg:col-span-4 lg:col-start-9 lg:row-span-2 lg:row-start-2">
            <span className="absolute right-6 top-6 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-semibold">
              New
            </span>
            <div className="flex flex-col items-center text-center">
              <span className="mt-3 grid size-12 place-items-center rounded-[14px] border border-line bg-white shadow-[0_2px_10px_-6px_rgba(9,9,11,0.25)]">
                <ShieldCheck className="size-5" strokeWidth={1.6} aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold">Industry Discovery</h3>
              <p className="mt-2 max-w-[250px] text-[13px] leading-relaxed text-muted">
                Browse live startup profiles by category, stage, and funding progress.
              </p>
              <span className="mt-4 inline-block">
                <TinyCta label="Browse All" to="/explore" />
              </span>
            </div>

            <div className="mt-6 flex-1 rounded-[18px] bg-white p-4 shadow-[0_10px_30px_-24px_rgba(9,9,11,0.4)] ring-1 ring-line/80">
              <p className="px-1 text-[11px] font-medium text-muted">Pick a category</p>
              <div className="mt-2 space-y-0.5">
                {categories.map((category) => (
                  <Link
                    key={category.label}
                    to={`/explore?category=${encodeURIComponent(category.label)}`}
                    className="flex items-center gap-3 rounded-xl px-1.5 py-[6.5px] transition-colors hover:bg-panel"
                  >
                    <span className={`grid size-7 place-items-center rounded-full ${category.color}`}>
                      <category.icon className="size-3.5" strokeWidth={1.8} />
                    </span>
                    <span className="text-[12px] font-medium text-ink">{category.label}</span>
                    <ChevronRight className="ml-auto size-3 text-subtle opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                ))}
              </div>
            </div>
          </Card>

          <Card className="group lg:col-span-8 lg:col-start-1 lg:row-start-3">
            <div className="flex h-full flex-col gap-6 sm:flex-row sm:items-center">
              <div className="max-w-[270px] shrink-0">
                <FeatureIcon icon={Settings2} />
                <h3 className="mt-5 text-lg font-semibold">Automated Reporting</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  Generate live funding curves, allocation charts, and Copilot signals without
                  spreadsheets.
                </p>
                <span className="mt-4 inline-block">
                  <TinyCta label="Open Analytics" to="/dashboard?tab=analytics" />
                </span>
              </div>

              <div
                ref={reportPreviewRef}
                className="relative flex h-[190px] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-[15px] bg-linear-to-br from-zinc-200 via-zinc-300 to-zinc-500 p-5 sm:h-[240px]"
              >
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.45),transparent_65%)]" />
                <div
                  data-report-sheen
                  className="pointer-events-none absolute -left-1/2 top-0 h-full w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/25 to-transparent"
                />
                <div className="pointer-events-none absolute inset-x-5 bottom-5 flex h-24 items-end gap-1.5 opacity-50 sm:inset-x-8 sm:bottom-7">
                  {[24, 42, 34, 58, 49, 76, 68, 92].map((bar, index) => (
                    <span
                      key={index}
                      data-report-bar
                      className="flex-1 origin-bottom rounded-t-[4px] bg-ink"
                      style={{ height: `${bar}%` }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setReportPlaying((playing) => !playing)}
                  aria-label={reportPlaying ? 'Pause the Automated Reporting preview' : 'Play the Automated Reporting preview'}
                  className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-xl transition-transform hover:scale-105"
                >
                  {reportPlaying ? (
                    <Pause className="size-5 fill-ink" strokeWidth={1} />
                  ) : (
                    <Play className="ml-0.5 size-5 fill-ink" strokeWidth={1} />
                  )}
                </button>
                <span className="absolute left-4 top-4 rounded-full border border-white/50 bg-white/55 px-2.5 py-1 text-[9px] font-semibold text-zinc-800 backdrop-blur-sm">
                  LIVE FUNDING MOMENTUM
                </span>
                <button
                  type="button"
                  onClick={() => setReportOpen(true)}
                  className="absolute bottom-3 right-3 rounded-full bg-zinc-900/75 px-3 py-1.5 text-[9px] font-semibold text-white backdrop-blur-sm transition-colors hover:bg-zinc-900"
                >
                  Preview report
                </button>
              </div>
            </div>
          </Card>
        </div>
      </Reveal>

      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Automated Startup Reporting"
        description="Real-time funding momentum, allocation charts, and help request mix inside your dashboard."
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Cumulative Curve', value: '30d · 90d · 1y · All', hint: 'Real ledger dates' },
              { label: 'Round Allocation', value: 'Per startup', hint: 'Interactive donut' },
              { label: 'Help Mix', value: '5 request kinds', hint: 'Mentorship to hiring' },
            ].map((item) => (
              <div key={item.label} className="rounded-[14px] border border-line bg-panel/50 p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
                  {item.label}
                </p>
                <p className="mt-1.5 font-display text-[17px] font-semibold text-ink">
                  {item.value}
                </p>
                <p className="mt-0.5 text-[10px] text-muted">{item.hint}</p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Link
              to="/dashboard?tab=analytics"
              onClick={() => setReportOpen(false)}
              className={buttonStyles({ size: 'sm' })}
            >
              Open Dashboard Analytics <ChevronRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </Modal>
    </section>
  )
}
