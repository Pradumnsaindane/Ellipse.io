import { AtSign, BadgeCheck } from 'lucide-react'
import portrait from '@/assets/people/portrait-woman.jpg'
import avatar1 from '@/assets/people/woman-3.jpg'
import avatar2 from '@/assets/people/man-2.jpg'
import avatar3 from '@/assets/people/woman-4.jpg'
import avatar4 from '@/assets/people/man-4.jpg'
import avatar5 from '@/assets/people/man-5.jpg'
import { Reveal } from '@/components/ui/Reveal'
import { Stars } from '@/components/ui/Stars'

function VerifiedRow({
  name,
  avatar,
  dark = false,
}: {
  name: string
  avatar: string
  dark?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2.5">
        <img src={avatar} alt="" className="size-7 rounded-full object-cover" />
        <span className={dark ? 'text-[11px] font-semibold text-white' : 'text-[11px] font-semibold'}>
          {name}
        </span>
        <BadgeCheck
          className={dark ? 'size-3.5 text-white/80' : 'size-3.5 text-brand'}
          strokeWidth={2}
          aria-label="Verified founder or investor"
        />
      </div>
      <Stars count={5} size={11} />
    </div>
  )
}

function ReviewCard({
  quote,
  name,
  avatar,
  className,
}: {
  quote: string
  name: string
  avatar: string
  className?: string
}) {
  return (
    <article
      className={`card-interactive flex h-full flex-col justify-between rounded-[22px] border border-line bg-[#f7f7f8] p-6 sm:p-7 ${className ?? ''}`}
    >
      <p className="text-[13px] leading-[1.75] text-ink sm:text-[14px]">{quote}</p>
      <div className="mt-5">
        <VerifiedRow name={name} avatar={avatar} />
      </div>
    </article>
  )
}

export function TestimonialsSection() {
  return (
    <section id="reviews" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <AtSign className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 max-w-2xl text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[44px] lg:text-[50px]">
          Success Stories from Founders
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Founders, backers, and operators on what changes when the whole startup journey lives in
          one ecosystem.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <Stars count={5} size={14} />
          <span className="text-[11px] font-semibold text-ink">Rated 4.7 of 5</span>
        </div>
      </Reveal>

      <Reveal className="mt-10" delay={80}>
        <div className="grid gap-4 lg:grid-cols-12 lg:grid-rows-[300px_300px_280px]">
          <ReviewCard
            className="lg:col-span-4 lg:col-start-1 lg:row-start-1"
            quote="The profile finally explains our business the way we would in a first meeting — problem, model, traction, round. Investors arrive already oriented."
            name="Noor Haddad · Investor"
            avatar={avatar1}
          />

          <article className="card-interactive relative min-h-[420px] overflow-hidden rounded-[22px] lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
            <img
              src={portrait}
              alt="Portrait of Lena Ortiz, an investor in the Ellipse ecosystem"
              loading="lazy"
              data-gsap-media
              className="size-full object-cover object-[center_22%]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-[#0b1f2a]/95 via-[#0b1f2a]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <blockquote className="max-w-2xl font-display text-[27px] font-semibold leading-[1.12] tracking-[-0.04em] text-white sm:text-[34px]">
                “Ellipse has completely transformed how we discover and back founders.”
              </blockquote>
              <p className="mt-3 max-w-lg text-[12px] leading-relaxed text-white/75 sm:text-[13px]">
                Every team I look at has already told me what they are building, who it is for, and
                where the round stands. The first call starts further along.
              </p>
              <div className="mt-4">
                <VerifiedRow name="Lena Ortiz · Investor" avatar={avatar3} dark />
              </div>
            </div>
          </article>

          <ReviewCard
            className="lg:col-span-4 lg:col-start-1 lg:row-start-2"
            quote="When we published, we expected a directory listing. We got three customer intros and a mentor who had already solved our onboarding problem."
            name="Arjun Patel · Verdant Grid"
            avatar={avatar2}
          />

          <ReviewCard
            className="lg:col-span-8 lg:col-start-1 lg:row-start-3"
            quote="The workspace keeps the whole story in one place: who backed us, what they asked for, which help requests are still open, and what moved this month. We stopped stitching updates together across four tools."
            name="Maya Chen · Nimbus Labs"
            avatar={avatar4}
          />

          <ReviewCard
            className="lg:col-span-4 lg:col-start-9 lg:row-start-3"
            quote="The most useful signal was not a number. It was seeing which specific help requests kept coming back — that is where our next hire came from."
            name="Sam Rivera · Operator"
            avatar={avatar5}
          />
        </div>
        <p className="mt-4 text-center text-[10px] text-subtle">
          Stories reflect the seeded demo ecosystem. Explore live profiles to see who is building
          now.
        </p>
      </Reveal>
    </section>
  )
}
