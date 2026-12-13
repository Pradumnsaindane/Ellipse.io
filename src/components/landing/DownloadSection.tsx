import { Link } from 'react-router-dom'
import bannerPeople from '@/assets/landing/banner-people.jpg'
import { StoreButtons } from '@/components/landing/StoreButtons'
import { Reveal } from '@/components/ui/Reveal'

export function DownloadSection() {
  return (
    <section id="download" className="container-page scroll-mt-28 pt-28 sm:pt-36">
      <Reveal>
        <div className="relative overflow-hidden rounded-[25px] bg-[#075985]">
          <div className="absolute inset-y-0 right-0 w-full sm:w-[72%]">
            <img
              src={bannerPeople}
              alt="Founders smiling while using the Ellipse app"
              loading="lazy"
              className="size-full object-cover object-[62%_center] opacity-55 sm:opacity-100"
            />
            <div className="absolute inset-0 bg-linear-to-r from-[#075985] via-[#075985]/85 to-transparent sm:via-[#075985]/45" />
            <div className="absolute inset-0 bg-linear-to-t from-[#075985]/60 via-transparent to-transparent sm:from-transparent" />
          </div>

          <div className="relative z-10 flex min-h-[440px] max-w-[560px] flex-col justify-center p-7 sm:min-h-[500px] sm:p-12 lg:p-14">
            <h2 className="text-balance font-display text-[32px] font-semibold leading-[1.06] tracking-[-0.045em] text-white sm:text-[42px] lg:text-[46px]">
              Take Control with an Interface That Just Works
            </h2>
            <p className="mt-4 max-w-[400px] text-[13px] leading-relaxed text-white/75 sm:text-sm">
              Unlock your potential by scheduling a consultation with our experts.
            </p>
            <StoreButtons className="mt-7" inverse />
            <div className="mt-7 flex flex-wrap items-center gap-4 text-[11px] text-white/65">
              <span>Available on iOS and Android</span>
              <span className="h-3 w-px bg-white/25" aria-hidden="true" />
              <Link to="/signup?next=/publish" className="font-semibold text-white hover:underline">
                Publish your startup on Ellipse
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
