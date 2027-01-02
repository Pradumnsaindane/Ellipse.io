import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import bannerPeople from '@/assets/landing/banner-people.jpg'
import carouselMain from '@/assets/landing/carousel-main.jpg'
import team from '@/assets/people/team.jpg'
import { cn } from '@/lib/cn'
import { Reveal } from '@/components/ui/Reveal'

const slides = [
  {
    src: team,
    alt: 'A startup team working together around a table',
    overlay: true,
  },
  {
    src: carouselMain,
    alt: 'People collaborating in a blue room beneath a large 9:41 clock and an Ellipse chart overlay',
    overlay: false,
  },
  {
    src: bannerPeople,
    alt: 'A founder smiling while using the Ellipse app on a phone',
    overlay: true,
  },
]

export function CarouselSection() {
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(1)

  const goTo = useCallback((index: number) => {
    const track = trackRef.current
    if (!track) return
    const clamped = (index + slides.length) % slides.length
    const child = track.children[clamped] as HTMLElement | undefined
    if (!child) return
    track.scrollTo({
      left: child.offsetLeft - (track.clientWidth - child.clientWidth) / 2,
      behavior: 'smooth',
    })
    setActive(clamped)
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const center = () => {
      const child = track.children[1] as HTMLElement | undefined
      if (!child) return
      track.scrollLeft = child.offsetLeft - (track.clientWidth - child.clientWidth) / 2
    }
    const frame = window.requestAnimationFrame(center)
    window.addEventListener('resize', center)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', center)
    }
  }, [])

  const handleScroll = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const center = track.scrollLeft + track.clientWidth / 2
    let closest = 0
    let distance = Number.POSITIVE_INFINITY
    Array.from(track.children).forEach((child, index) => {
      const element = child as HTMLElement
      const childCenter = element.offsetLeft + element.clientWidth / 2
      const nextDistance = Math.abs(center - childCenter)
      if (nextDistance < distance) {
        distance = nextDistance
        closest = index
      }
    })
    setActive(closest)
  }, [])

  return (
    <section className="pt-28">
      <Reveal className="container-page flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <CalendarDays className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-[34px] font-semibold leading-[1.1] sm:text-[44px] lg:text-[50px]">
          Maximize Your Startup Time
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Each component is modular, reusable, and optimized for real-world use cases. Teams can
          move faster while maintaining consistency.
        </p>
      </Reveal>

      <Reveal className="relative mt-11">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2"
          style={{
            paddingLeft: 'max(16px, calc((100vw - min(82vw, 1280px)) / 2))',
            paddingRight: 'max(16px, calc((100vw - min(82vw, 1280px)) / 2))',
          }}
          aria-label="Product media carousel"
        >
          {slides.map((slide, index) => (
            <div
              key={index}
              className="relative aspect-[16/10] w-[calc(100vw-32px)] shrink-0 snap-center overflow-hidden rounded-[20px] bg-[#f4f4f5] shadow-[0_24px_60px_-40px_rgba(9,9,11,0.4)] sm:aspect-[780/455] sm:w-[min(82vw,1280px)] sm:rounded-[24px]"
            >
              <img
                src={slide.src}
                alt={slide.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                data-gsap-media
                className="size-full object-cover"
              />
              {slide.overlay ? (
                <div className="absolute inset-0 bg-linear-to-b from-black/20 via-transparent to-black/35">
                  <div className="absolute inset-x-0 top-5 flex flex-col items-center text-center text-white">
                    <span className="text-[11px] font-medium tracking-wide">Jun 10 · Cupertino</span>
                    <span className="font-display text-[64px] font-semibold leading-none tracking-[-0.06em] sm:text-[82px]">
                      9:41
                    </span>
                  </div>
                </div>
              ) : null}
            </div>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label="Previous slide"
            className="grid size-9 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-panel"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Carousel slides">
            {slides.map((_, index) => (
              <button
                key={index}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-label={`Go to slide ${index + 1}`}
                onClick={() => goTo(index)}
                className={cn(
                  'h-2 rounded-full transition-all',
                  active === index ? 'w-6 bg-ink' : 'w-2 bg-zinc-300 hover:bg-zinc-400',
                )}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => goTo(active + 1)}
            aria-label="Next slide"
            className="grid size-9 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-panel"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </Reveal>
    </section>
  )
}
