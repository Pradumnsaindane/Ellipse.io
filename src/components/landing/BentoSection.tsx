import {
  Atom,
  AudioLines,
  Banknote,
  CalendarDays,
  ChevronRight,
  Circle,
  Clapperboard,
  Cloud,
  Fingerprint,
  Flame,
  Heart,
  Languages,
  LayoutGrid,
  Map,
  MonitorSmartphone,
  Package,
  PanelsLeftBottom,
  Play,
  ReceiptText,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  SquareTerminal,
  UtensilsCrossed,
  WalletCards,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import bentoPhone from '@/assets/landing/bento-phone.jpg'
import br from '@/assets/flags/br.png'
import ch from '@/assets/flags/ch.png'
import de from '@/assets/flags/de.png'
import fr from '@/assets/flags/fr.png'
import gb from '@/assets/flags/gb.png'
import us from '@/assets/flags/us.png'
import { Reveal } from '@/components/ui/Reveal'

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={`relative overflow-hidden rounded-[25px] bg-[#f4f4f5] p-6 sm:p-7 lg:p-8 ${className}`}
    >
      {children}
    </div>
  )
}

function FeatureIcon({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="grid size-11 place-items-center rounded-[13px] border border-line bg-white text-ink shadow-[0_2px_10px_-6px_rgba(9,9,11,0.25)]">
      <Icon className="size-[18px]" strokeWidth={1.7} aria-hidden="true" />
    </span>
  )
}

function TinyCta({ label }: { label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink transition-colors group-hover:bg-panel">
      {label}
      <ChevronRight className="size-3" />
    </span>
  )
}

const integrations: Array<{ icon: LucideIcon; faded?: boolean }> = [
  { icon: AudioLines },
  { icon: ShoppingBag },
  { icon: Package },
  { icon: PanelsLeftBottom },
  { icon: CalendarDays },
  { icon: Fingerprint },
  { icon: ShieldCheck },
  { icon: Cloud },
  { icon: SquareTerminal },
  { icon: Map, faded: true },
  { icon: Flame, faded: true },
  { icon: Sparkles, faded: true },
]

const categories = [
  { icon: ReceiptText, label: 'Bills', color: 'bg-orange-100 text-orange-600' },
  { icon: Banknote, label: 'Cash', color: 'bg-lime-100 text-lime-700' },
  { icon: UtensilsCrossed, label: 'Eating out', color: 'bg-blue-100 text-blue-600' },
  { icon: Clapperboard, label: 'Entertainment', color: 'bg-teal-100 text-teal-700' },
  { icon: WalletCards, label: 'Expenses', color: 'bg-cyan-100 text-cyan-700' },
  { icon: Heart, label: 'Family', color: 'bg-pink-100 text-pink-600' },
  { icon: LayoutGrid, label: 'General', color: 'bg-zinc-100 text-zinc-600' },
  { icon: Circle, label: 'Fitness', color: 'bg-rose-100 text-rose-500' },
]

export function BentoSection() {
  return (
    <section id="features" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.25)]">
          <Languages className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-balance text-[34px] font-semibold leading-[1.1] sm:text-[44px] lg:text-[50px]">
          Achieve More with Effortless Organization
        </h2>
        <p className="mt-4 max-w-lg text-pretty text-[14px] leading-relaxed text-muted sm:text-[15px]">
          Work faster and smarter with an interface built for focus, speed, and flexibility
        </p>
      </Reveal>

      <Reveal className="mt-12" delay={80}>
        <div className="grid gap-5 lg:grid-cols-12 lg:grid-rows-[430px_360px_330px]">
          <Card className="group flex flex-col items-center text-center lg:col-span-4 lg:col-start-1 lg:row-span-2 lg:row-start-1">
            <span className="absolute right-6 top-6 rounded-full bg-ink px-3 py-1.5 text-[10px] font-semibold text-white">
              Popular
            </span>
            <div className="mt-3 flex flex-col items-center">
              <FeatureIcon icon={MonitorSmartphone} />
              <h3 className="mt-5 text-lg font-semibold">Fully Focused</h3>
              <p className="mt-2 max-w-[260px] text-[13px] leading-relaxed text-muted">
                Your data and websites are protected with enterprise-grade encryption.
              </p>
              <span className="mt-4">
                <TinyCta label="Get Early Access" />
              </span>
            </div>
            <div className="relative mt-7 w-full flex-1 overflow-hidden">
              <img
                src={bentoPhone}
                alt="Ellipse verification screen showing a four digit code"
                loading="lazy"
                className="absolute bottom-0 left-1/2 h-[92%] w-[235px] -translate-x-1/2 rounded-t-[32px] object-cover shadow-[0_24px_50px_-24px_rgba(9,9,11,0.5)] ring-1 ring-black/10 transition-transform duration-500 group-hover:-translate-y-1"
              />
            </div>
          </Card>

          <Card className="group lg:col-span-8 lg:col-start-5 lg:row-start-1">
            <div className="flex h-full flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
              <div className="max-w-[270px]">
                <FeatureIcon icon={Atom} />
                <h3 className="mt-5 text-lg font-semibold">Integrations Hub</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  Connect seamlessly with tools you already use to boost productivity.
                </p>
                <span className="mt-4 inline-block">
                  <TinyCta label="Try for Free" />
                </span>
              </div>
              <div className="grid shrink-0 grid-cols-4 gap-2.5 sm:gap-3">
                {integrations.map((integration, index) => (
                  <span
                    key={index}
                    className={`grid size-11 place-items-center rounded-[12px] border border-line bg-white shadow-[0_1px_4px_rgba(9,9,11,0.04)] sm:size-12 ${
                      integration.faded ? 'opacity-35' : ''
                    }`}
                  >
                    <integration.icon className="size-[18px]" strokeWidth={1.5} />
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
            <h3 className="mt-6 text-lg font-semibold">Easy Manager</h3>
            <p className="mt-2 max-w-[280px] text-[13px] leading-relaxed text-muted">
              Connect seamlessly with tools you already use to boost productivity.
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
              <h3 className="mt-4 text-lg font-semibold">Advanced Tools</h3>
              <p className="mt-2 max-w-[250px] text-[13px] leading-relaxed text-muted">
                Your data and websites are protected with enterprise-grade encryption.
              </p>
              <span className="mt-4 inline-block">
                <TinyCta label="Get Early Access" />
              </span>
            </div>

            <div className="mt-7 flex-1 rounded-[18px] bg-white p-4 shadow-[0_10px_30px_-24px_rgba(9,9,11,0.4)] ring-1 ring-line/80">
              <p className="px-1 text-[11px] font-medium text-muted">Pick a category</p>
              <div className="mt-2.5 space-y-0.5">
                {categories.map((category) => (
                  <div
                    key={category.label}
                    className="flex items-center gap-3 rounded-xl px-1.5 py-[7px] transition-colors hover:bg-panel"
                  >
                    <span
                      className={`grid size-7 place-items-center rounded-full ${category.color}`}
                    >
                      <category.icon className="size-3.5" strokeWidth={1.8} />
                    </span>
                    <span className="text-[12px] font-medium text-ink">{category.label}</span>
                  </div>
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
                  Generate clean, clear reports without lifting a finger — on autopilot.
                </p>
                <span className="mt-4 inline-block">
                  <TinyCta label="Get Early Access" />
                </span>
              </div>
              <div className="relative h-[190px] flex-1 overflow-hidden rounded-[15px] bg-linear-to-b from-zinc-300 via-zinc-400 to-zinc-600 sm:h-[240px]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,255,255,0.35),transparent_60%)]" />
                <button
                  type="button"
                  aria-label="Play the Automated Reporting preview"
                  className="absolute left-1/2 top-1/2 grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-xl transition-transform hover:scale-105"
                >
                  <Play className="ml-0.5 size-5 fill-ink" strokeWidth={1} />
                </button>
              </div>
            </div>
          </Card>
        </div>
      </Reveal>
    </section>
  )
}
