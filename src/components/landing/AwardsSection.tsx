import { CheckCheck, Globe2, Store } from 'lucide-react'
import { AwardLaurel } from '@/components/landing/AwardLaurel'
import { Reveal } from '@/components/ui/Reveal'
import { Stars } from '@/components/ui/Stars'

const ratings = [
  { icon: Globe2, score: '4.7', source: 'TrustApp' },
  { icon: CheckCheck, score: '4.8', source: 'Reviews' },
  { icon: Store, score: '4.7', source: 'Google Store' },
]

export function AwardsSection() {
  return (
    <section className="container-page pt-14 sm:pt-20">
      <Reveal className="flex flex-col items-center gap-8">
        <div className="flex flex-col items-center justify-center gap-4 sm:flex-row sm:gap-8">
          <AwardLaurel
            label={
              <>
                Award Winning
                <br />
                Theme
              </>
            }
          />
          <span className="hidden h-10 w-px bg-line sm:block" aria-hidden="true" />
          <AwardLaurel
            label={
              <>
                Recognized for
                <br />
                Excellence in Innovation
              </>
            }
          />
        </div>

        <p className="text-center text-[13px] text-muted sm:text-sm">
          Trusted by over 2,000 of the world&rsquo;s leading companies
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {ratings.map((rating) => (
            <div
              key={rating.source}
              className="flex items-center gap-2.5 rounded-full border border-line bg-white px-4 py-2.5 shadow-[0_1px_0_rgba(9,9,11,0.03)] sm:px-5"
            >
              <rating.icon className="size-4 text-muted" strokeWidth={1.7} aria-hidden="true" />
              <span className="flex items-baseline gap-1.5">
                <span className="text-[13px] font-semibold">{rating.score}</span>
                <span className="text-[12px] text-muted">on {rating.source}</span>
              </span>
              <Stars count={5} size={10} className="hidden sm:inline-flex" />
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  )
}
