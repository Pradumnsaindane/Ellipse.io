import { Circle, Hexagon, Layers, Sparkles, Square, Sun, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Reveal } from '@/components/ui/Reveal'
import { Stars } from '@/components/ui/Stars'
import avatar1 from '@/assets/people/woman-1.jpg'
import avatar2 from '@/assets/people/man-1.jpg'
import avatar3 from '@/assets/people/woman-2.jpg'

const logos = [
  { icon: Circle, name: 'Balance' },
  { icon: Square, name: 'Summit' },
  { icon: Sun, name: 'Horizon' },
  { icon: Sparkles, name: 'Elevate' },
  { icon: Hexagon, name: 'Pioneer' },
  { icon: Layers, name: 'Legacy' },
]

export function CredibilitySection() {
  return (
    <section className="container-page pt-28">
      <Reveal>
        <div className="rounded-[25px] bg-[#f4f4f5] p-7 sm:p-10 lg:p-14">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div>
              <div className="flex items-center gap-2">
                <Stars count={5} size={15} />
                <span className="text-[11px] font-medium text-muted">Rated 4.9 of 5</span>
              </div>
              <h2 className="mt-4 max-w-[430px] text-[30px] font-semibold leading-[1.12] tracking-[-0.04em] sm:text-[38px]">
                Bespoke Solutions for Users Across the Globe
              </h2>
              <p className="mt-4 text-[14px] text-muted">Trusted by over 2,000 leading companies</p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <div className="flex -space-x-2.5">
                  {[avatar1, avatar2, avatar3].map((src, index) => (
                    <img
                      key={index}
                      src={src}
                      alt={['Ellipse customer', 'Ellipse customer', 'Ellipse customer'][index]}
                      className="size-11 rounded-full border-[3px] border-[#f4f4f5] object-cover"
                    />
                  ))}
                </div>
                <Link to="/explore">
                  <Button size="sm" className="h-10 pl-4 pr-3">
                    Check Pricing
                    <ChevronRight className="size-3.5" />
                  </Button>
                </Link>
              </div>
            </div>

            <div className="rounded-[20px] bg-white p-6 shadow-[0_1px_0_rgba(9,9,11,0.02)] sm:p-8">
              <p className="text-center text-[11px] font-medium text-muted">
                Trusted by over 2,000 leading companies
              </p>
              <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-7 sm:grid-cols-3">
                {logos.map((logo) => (
                  <div key={logo.name} className="flex items-center justify-center gap-2">
                    <logo.icon className="size-4 text-zinc-500" strokeWidth={2} aria-hidden="true" />
                    <span className="text-[15px] font-semibold tracking-[-0.03em] text-zinc-600 sm:text-base">
                      {logo.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
