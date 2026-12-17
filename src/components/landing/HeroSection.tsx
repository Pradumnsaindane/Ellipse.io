import { ArrowRight, ArrowUpRight, BadgeCheck } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'
import bentoPhone from '@/assets/landing/bento-phone.jpg'
import phoneCard from '@/assets/landing/phone-card.jpg'
import phoneProfile from '@/assets/landing/phone-profile.jpg'
import phoneWelcome from '@/assets/landing/phone-welcome.jpg'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'

function PhoneCard({
  src,
  alt,
  className,
  priority,
}: {
  src: string
  alt: string
  className: string
  priority?: boolean
}) {
  return (
    <div
      className={cn(
        'relative shrink-0 overflow-hidden rounded-[28px] bg-[#f4f4f5] shadow-[0_30px_80px_-42px_rgba(9,9,11,0.48)] ring-1 ring-black/[0.06]',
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
  const reduced = useReducedMotion()

  return (
    <section className="relative overflow-hidden pt-[132px] sm:pt-[150px]">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#f5f6f7] via-[#fafafa] to-white" />
      <div className="hero-speckle pointer-events-none absolute inset-x-0 top-20 h-[420px] opacity-55" />

      <div className="container-page relative z-10">
        <div className="mx-auto flex max-w-[720px] flex-col items-center text-center">
          <motion.span
            initial={reduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[11px] font-semibold text-ink"
          >
            The Ellipse ecosystem
          </motion.span>

          <motion.h1
            initial={reduced ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.05 }}
            className="mt-5 text-balance text-[43px] font-semibold leading-[1.02] tracking-[-0.055em] sm:text-[58px] lg:text-[66px]"
          >
            Publish Startups
            <br />
            And Build Momentum
          </motion.h1>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.14 }}
            className="mt-5 max-w-[580px] text-pretty text-[15px] leading-[1.75] text-muted sm:text-[17px]"
          >
            Discover ambitious teams, meet the right backers, and manage every next step from one
            connected startup workspace.
          </motion.p>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.22 }}
            className="mt-7 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row"
          >
            <Link
              to="/signup?next=/publish"
              className={buttonStyles({ size: 'lg', className: 'w-full sm:w-auto' })}
            >
              Publish your startup
              <ArrowRight className="size-4" />
            </Link>
            <Link
              to="/explore"
              className={buttonStyles({
                variant: 'secondary',
                size: 'lg',
                className: 'w-full bg-white sm:w-auto',
              })}
            >
              Explore startups
              <ArrowUpRight className="size-4" />
            </Link>
          </motion.div>

          <motion.p
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-5 inline-flex items-center gap-1.5 text-[10.5px] font-medium text-subtle"
          >
            <BadgeCheck className="size-3.5 text-brand" />
            Public profiles, live funding context, and direct founder collaboration
          </motion.p>
        </div>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.18 }}
        className="relative z-10 mt-12 overflow-hidden pb-4 sm:mt-14"
      >
        <div className="relative left-1/2 w-[980px] -translate-x-1/2 sm:w-[1180px] lg:w-[1320px]">
          <div className="flex items-end justify-center gap-3 sm:gap-5">
            <PhoneCard
              src={phoneProfile}
              alt="Ellipse startup profile and traction screen"
              className="mt-16 h-[300px] w-[150px] translate-y-8 opacity-80 sm:h-[430px] sm:w-[205px] sm:translate-y-10 lg:h-[480px] lg:w-[225px]"
            />
            <PhoneCard
              src={bentoPhone}
              alt="Ellipse startup verification screen"
              className="mt-8 h-[400px] w-[190px] translate-y-4 sm:h-[510px] sm:w-[250px] sm:translate-y-5 lg:h-[548px] lg:w-[262px]"
            />
            <PhoneCard
              src={phoneWelcome}
              priority
              alt="Ellipse welcome back login screen"
              className="h-[470px] w-[228px] sm:h-[590px] sm:w-[288px] lg:h-[632px] lg:w-[305px]"
            />
            <PhoneCard
              src={phoneCard}
              alt="Ellipse funding and commitment screen"
              className="mt-8 h-[400px] w-[190px] translate-y-4 sm:h-[510px] sm:w-[250px] sm:translate-y-5 lg:h-[548px] lg:w-[262px]"
            />
            <PhoneCard
              src={phoneProfile}
              alt="Ellipse founder workspace screen"
              className="mt-16 h-[300px] w-[150px] translate-y-8 opacity-80 sm:h-[430px] sm:w-[205px] sm:translate-y-10 lg:h-[480px] lg:w-[225px]"
            />
          </div>
        </div>

        <div className="mt-9 flex items-center justify-center gap-1.5" aria-label="Product showcase pagination">
          <span className="h-2.5 w-6 rounded-full bg-ink" />
          {Array.from({ length: 5 }).map((_, index) => (
            <span key={index} className="size-2.5 rounded-full bg-zinc-300" />
          ))}
        </div>
      </motion.div>
    </section>
  )
}
