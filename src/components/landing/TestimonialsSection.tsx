import { AtSign, BadgeCheck } from 'lucide-react'
import portrait from '@/assets/people/portrait-woman.jpg'
import avatar1 from '@/assets/people/woman-3.jpg'
import avatar2 from '@/assets/people/man-2.jpg'
import avatar3 from '@/assets/people/woman-4.jpg'
import avatar4 from '@/assets/people/man-4.jpg'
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
    <div className="flex items-center gap-2.5">
      <img src={avatar} alt="" className="size-7 rounded-full object-cover" />
      <span className={dark ? 'text-[11px] font-semibold text-white' : 'text-[11px] font-semibold'}>
        {name}
      </span>
      <BadgeCheck
        className={dark ? 'size-3.5 text-white/80' : 'size-3.5 text-ink'}
        strokeWidth={2}
        aria-label="Verified customer"
      />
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
      className={`flex h-full flex-col justify-between rounded-[22px] bg-[#f4f4f5] p-6 sm:p-7 ${className ?? ''}`}
    >
      <p className="text-[13px] leading-[1.75] text-ink sm:text-[14px]">{quote}</p>
      <div className="mt-5">
        <VerifiedRow name={name} avatar={avatar} />
        <Stars count={5} size={12} className="mt-2" />
      </div>
    </article>
  )
}

export function TestimonialsSection() {
  return (
    <section id="reviews" className="container-page scroll-mt-28 pt-28 sm:pt-36">
      <Reveal className="flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <AtSign className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-[34px] font-semibold leading-[1.08] sm:text-[44px] lg:text-[50px]">
          Success Stories from Clients
        </h2>
        <p className="mt-4 text-[14px] text-muted sm:text-[15px]">
          Work faster and smarter with an interface built for focus, speed, and flexibility
        </p>
        <div className="mt-4 flex items-center gap-2">
          <Stars count={5} size={16} />
          <span className="text-[11px] font-medium text-muted">Rated 4.7 of 5</span>
        </div>
      </Reveal>

      <Reveal className="mt-10" delay={80}>
        <div className="grid gap-5 lg:grid-cols-12 lg:grid-rows-[300px_300px_280px]">
          <ReviewCard
            className="lg:col-span-4 lg:col-start-1 lg:row-start-1"
            quote="What a brilliant app! It’s packed with features that make it easy to adapt to our unique needs."
            name="Noor Haddad"
            avatar={avatar1}
          />

          <article className="relative min-h-[420px] overflow-hidden rounded-[22px] lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
            <img
              src={portrait}
              alt="Portrait of Amara Okafor, founder of Northstar"
              loading="lazy"
              className="size-full object-cover object-[center_22%]"
            />
            <div className="absolute inset-0 bg-linear-to-t from-[#0b1f2a]/95 via-[#0b1f2a]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <blockquote className="max-w-2xl font-display text-[27px] font-semibold leading-[1.12] tracking-[-0.04em] text-white sm:text-[34px]">
                “Ellipse has completely transformed our digital presence.”
              </blockquote>
              <p className="mt-3 max-w-lg text-[12px] leading-relaxed text-white/75 sm:text-[13px]">
                A partnership that continuously delivers value, vision, and real-world impact
                across every project.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <VerifiedRow name="Amara Okafor · Northstar" avatar={avatar3} dark />
                <Stars count={5} size={12} />
              </div>
            </div>
          </article>

          <ReviewCard
            className="lg:col-span-4 lg:col-start-1 lg:row-start-2"
            quote="Absolutely love this app! The support team is amazing, and the app keeps getting better with each update."
            name="Jordan Lee"
            avatar={avatar2}
          />

          <ReviewCard
            className="lg:col-span-8 lg:col-start-1 lg:row-start-3"
            quote="The app has completely transformed the way our team works together! The intuitive interface makes it easy for everyone to jump in, regardless of their tech skills. We’ve seen a significant increase in our productivity and sales! Thanks for your awesome work."
            name="Maya Chen · Nimbus Labs"
            avatar={avatar4}
          />

          <ReviewCard
            className="lg:col-span-4 lg:col-start-9 lg:row-start-3"
            quote="Exceptional consulting insight guided our expansion into new markets with measurable, lasting success."
            name="Arjun Patel · Verdant Grid"
            avatar={avatar1}
          />
        </div>
      </Reveal>
    </section>
  )
}
