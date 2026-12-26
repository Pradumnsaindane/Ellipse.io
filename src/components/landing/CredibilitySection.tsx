import {
  Bot,
  BrainCircuit,
  ChevronRight,
  Compass,
  HeartPulse,
  Layers,
  Leaf,
  WalletCards,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import avatar1 from '@/assets/people/woman-1.jpg'
import avatar2 from '@/assets/people/man-1.jpg'
import avatar3 from '@/assets/people/woman-2.jpg'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'
import { Stars } from '@/components/ui/Stars'

const sectors = [
  { icon: BrainCircuit, name: 'AI & ML' },
  { icon: Leaf, name: 'Climate' },
  { icon: WalletCards, name: 'Fintech' },
  { icon: HeartPulse, name: 'Health' },
  { icon: Bot, name: 'Robotics' },
  { icon: Layers, name: 'SaaS' },
]

export function CredibilitySection() {
  return (
    <section className="container-page pt-24 sm:pt-32">
      <Reveal>
        <div className="rounded-[25px] bg-[#f4f4f5] p-7 sm:p-10 lg:p-14">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div>
              <div className="flex items-center gap-2">
                <Stars count={5} size={15} />
                <span className="text-[11px] font-medium text-muted">Rated 4.9 of 5</span>
              </div>
              <h2 className="mt-4 max-w-[430px] text-[30px] font-semibold leading-[1.12] tracking-[-0.04em] sm:text-[38px]">
                Built for Founders and Investors Across the Globe
              </h2>
              <p className="mt-4 text-[14px] text-muted">
                Connecting ambitious startup teams, backers, and operators worldwide
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <div className="flex -space-x-2.5">
                  {[avatar1, avatar2, avatar3].map((src, index) => (
                    <img
                      key={index}
                      src={src}
                      alt={`Ellipse community member ${index + 1}`}
                      className="size-11 rounded-full border-[3px] border-[#f4f4f5] object-cover"
                    />
                  ))}
                </div>
                <Link to="/#pricing">
                  <Button size="sm" className="h-10 pl-4 pr-3">
                    Check Pricing
                    <ChevronRight className="size-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="rounded-[20px] bg-white p-6 shadow-[0_1px_0_rgba(9,9,11,0.02)] sm:p-8">
              <p className="inline-flex w-full items-center justify-center gap-1.5 text-center text-[11px] font-medium text-muted">
                <Compass className="size-3.5 text-brand" />
                Explore active startup categories
              </p>
              <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
                {sectors.map((sector) => (
                  <Link
                    key={sector.name}
                    to={`/explore?category=${encodeURIComponent(sector.name)}`}
                    className="group flex items-center justify-center gap-2 rounded-xl py-1.5 transition-colors hover:bg-panel/70"
                  >
                    <sector.icon
                      className="size-4 text-zinc-500 transition-colors group-hover:text-brand"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span className="text-[14px] font-semibold tracking-[-0.02em] text-zinc-700 group-hover:text-ink sm:text-[15px]">
                      {sector.name}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
