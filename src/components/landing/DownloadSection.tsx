import { ArrowRight, Compass, Rocket } from 'lucide-react'
import { Link } from 'react-router-dom'
import bannerPeople from '@/assets/landing/banner-people.jpg'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'

export function DownloadSection() {
  return (
    <section id="download" className="container-page scroll-mt-28 pt-28 sm:pt-36">
      <Reveal>
        <div className="relative overflow-hidden rounded-[25px] bg-[#09090b]">
          <div className="absolute inset-y-0 right-0 w-full sm:w-[72%]">
            <img
              src={bannerPeople}
              alt="Founders smiling while using the Ellipse app"
              loading="lazy"
              data-gsap-media
              className="size-full object-cover object-[62%_center] opacity-55 sm:opacity-100"
            />
            <div className="absolute inset-0 bg-linear-to-r from-[#09090b] via-[#09090b]/85 to-transparent sm:via-[#09090b]/45" />
            <div className="absolute inset-0 bg-linear-to-t from-[#09090b]/60 via-transparent to-transparent sm:from-transparent" />
          </div>

          <div className="relative z-10 flex min-h-[440px] max-w-[560px] flex-col justify-center p-7 sm:min-h-[500px] sm:p-12 lg:p-14">
            <h2 className="text-balance font-display text-[32px] font-semibold leading-[1.06] tracking-[-0.045em] text-white sm:text-[42px] lg:text-[46px]">
              Turn your next milestone into momentum.
            </h2>
            <p className="mt-4 max-w-[400px] text-[13px] leading-relaxed text-white/75 sm:text-sm">
              Publish your startup, meet the people who can help, and keep funding, introductions,
              and progress moving in one place.
            </p>
            <div className="mt-7 flex flex-col gap-2.5 sm:flex-row">
              <Link
                to="/signup?next=/publish"
                className={buttonStyles({
                  size: 'lg',
                  className: 'w-full bg-white text-ink hover:bg-white/90 sm:w-auto',
                })}
              >
                Create your profile <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/explore"
                className={buttonStyles({
                  variant: 'secondary',
                  size: 'lg',
                  className:
                    'w-full border border-white/25 bg-white/[0.08] text-white hover:bg-white/[0.14] sm:w-auto',
                })}
              >
                <Compass className="size-4" /> Explore startups
              </Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-4 text-[11px] text-white/65">
              <span className="inline-flex items-center gap-1.5">
                <Rocket className="size-3.5" /> Built for founders and backers
              </span>
              <span className="h-3 w-px bg-white/25" aria-hidden="true" />
              <span>Free to explore</span>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
