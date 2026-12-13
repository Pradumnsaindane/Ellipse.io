import { ArrowUpRight, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import bentoPhone from '@/assets/landing/bento-phone.jpg'
import phoneCard from '@/assets/landing/phone-card.jpg'
import phoneProfile from '@/assets/landing/phone-profile.jpg'
import phoneWelcome from '@/assets/landing/phone-welcome.jpg'
import { StoreButtons } from '@/components/landing/StoreButtons'
import { cn } from '@/lib/cn'

function PhoneCard({
  src,
  alt,
  className,
  priority,
}: {
  src: string
  alt: string
  className?: string
  priority?: boolean
}) {
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-[28px] bg-panel shadow-[0_30px_80px_-40px_rgba(9,9,11,0.45)] ring-1 ring-black/5',
        className,
      )}
    >
      <img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        className="size-full object-cover"
      />
    </div>
  )
}

export function HeroSection() {
  return (
    <section className="relative overflow-hidden pt-[132px] sm:pt-[150px]">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#f3f3f4] via-[#fafafa] to-white" />
      <div className="hero-speckle pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />

      <div className="container-page relative z-10">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <span className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[11px] font-semibold tracking-[-0.01em] text-ink shadow-[0_1px_0_rgba(9,9,11,0.04)]">
            New Release
          </span>
          <h1 className="mt-6 text-balance text-[42px] font-semibold leading-[1.06] tracking-[-0.04em] sm:text-[56px] lg:text-[64px]">
            Build Apps Quickly
            <br />
            And Without Hassle
          </h1>
          <p className="mt-5 max-w-[520px] text-pretty text-[15px] leading-[1.75] text-muted sm:text-[17px]">
            Manage everything from ideas to deadlines in one clean workspace. Stay focused,
            organized, and on schedule.
          </p>
          <StoreButtons className="mt-7 justify-center" />
        </div>
      </div>

      <div className="relative z-10 mt-12 overflow-hidden pb-4 sm:mt-14">
        <div className="relative left-1/2 w-[980px] -translate-x-1/2 sm:w-[1180px] lg:w-[1320px]">
          <div className="flex items-end justify-center gap-3 sm:gap-5">
            <PhoneCard
              src={phoneCard}
              alt="Ellipse setup screen showing a new card form"
              className="mt-16 h-[300px] w-[150px] translate-y-8 opacity-80 sm:h-[430px] sm:w-[205px] sm:translate-y-10 lg:h-[480px] lg:w-[225px]"
            />
            <PhoneCard
              src={phoneProfile}
              alt="Ellipse profile screen with a photo and account details"
              className="mt-8 h-[400px] w-[190px] translate-y-4 sm:h-[510px] sm:w-[250px] sm:translate-y-5 lg:h-[548px] lg:w-[262px]"
            />
            <PhoneCard
              src={phoneWelcome}
              alt="Ellipse welcome back sign-in screen with a photographic background"
              priority
              className="h-[470px] w-[228px] sm:h-[590px] sm:w-[288px] lg:h-[632px] lg:w-[305px]"
            />
            <PhoneCard
              src={phoneCard}
              alt="Ellipse payment card screen"
              className="mt-8 h-[400px] w-[190px] translate-y-4 sm:h-[510px] sm:w-[250px] sm:translate-y-5 lg:h-[548px] lg:w-[262px]"
            />
            <PhoneCard
              src={bentoPhone}
              alt="Ellipse verification screen"
              className="mt-16 h-[300px] w-[150px] translate-y-8 opacity-80 sm:h-[430px] sm:w-[205px] sm:translate-y-10 lg:h-[480px] lg:w-[225px]"
            />
          </div>

          <Link
            to="/explore"
            className="absolute right-[6%] top-[54%] z-20 hidden items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[12px] font-semibold text-white shadow-xl transition-transform hover:-translate-y-0.5 lg:inline-flex"
          >
            More startups
            <ArrowUpRight className="size-4" strokeWidth={2} />
          </Link>
        </div>

        <div className="mt-9 flex items-center justify-center gap-1.5" aria-label="Showcase pagination">
          <span className="h-2.5 w-6 rounded-full bg-ink" />
          {Array.from({ length: 5 }).map((_, index) => (
            <span key={index} className="size-2.5 rounded-full bg-zinc-300" />
          ))}
        </div>
      </div>

      <div className="container-page relative z-10 mt-10 flex justify-center sm:mt-14">
        <Link
          to="/explore"
          className="group inline-flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.16em] text-subtle transition-colors hover:text-ink"
        >
          Explore the founders building with Ellipse
          <ChevronRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </section>
  )
}
