import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Pause,
  Play,
} from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'
import { mediaReelChapters as chapters } from './media-reel/mediaReelData'

const CHAPTER_MS = 5200

export function MediaShowcaseSection() {
  const reduced = useReducedMotion()
  const trackRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hovered, setHovered] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const isRunning = playing && !hovered && !expanded && !reduced

  const goTo = useCallback((index: number) => {
    const clamped = (index + chapters.length) % chapters.length
    setActive(clamped)
    const track = trackRef.current
    if (!track) return
    const child = track.children[clamped] as HTMLElement | undefined
    if (!child) return
    track.scrollTo({
      left: child.offsetLeft - (track.clientWidth - child.clientWidth) / 2,
      behavior: 'smooth',
    })
  }, [])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const centerActive = () => {
      const child = track.children[active] as HTMLElement | undefined
      if (!child) return
      track.scrollLeft = child.offsetLeft - (track.clientWidth - child.clientWidth) / 2
    }
    const frame = window.requestAnimationFrame(centerActive)
    window.addEventListener('resize', centerActive)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('resize', centerActive)
    }
  }, [active])

  useEffect(() => {
    if (!isRunning) return
    const timer = window.setInterval(() => {
      goTo(active + 1)
    }, CHAPTER_MS)
    return () => window.clearInterval(timer)
  }, [active, goTo, isRunning])

  const chapter = chapters[active]

  return (
    <section id="media" className="scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="container-page flex flex-col items-center text-center">
        <span className="grid size-14 place-items-center rounded-[18px] border border-line bg-white shadow-[0_3px_16px_-8px_rgba(9,9,11,0.2)]">
          <CalendarDays className="size-5" strokeWidth={1.7} aria-hidden="true" />
        </span>
        <h2 className="mt-6 text-[34px] font-semibold leading-[1.1] tracking-[-0.045em] sm:text-[44px] lg:text-[50px]">
          Maximize Your Startup Time
        </h2>
        <p className="mt-4 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
          Each workflow in Ellipse is connected — founders publish faster, investors review with
          context, and teams stay aligned.
        </p>
      </Reveal>

      <div
        className="relative mt-11"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      >
        <div
          ref={trackRef}
          className="no-scrollbar flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-smooth pb-2"
          style={{
            paddingLeft: 'max(20px, calc((100vw - min(86vw, 780px)) / 2))',
            paddingRight: 'max(20px, calc((100vw - min(86vw, 780px)) / 2))',
          }}
          aria-label="Ellipse product media carousel"
        >
          {chapters.map((slide, index) => {
            const isActive = index === active
            return (
              <div
                key={slide.id}
                onClick={() => goTo(index)}
                className={cn(
                  'relative aspect-[16/10] w-[86vw] shrink-0 cursor-pointer snap-center overflow-hidden rounded-[24px] bg-[#0b1014] shadow-[0_24px_60px_-40px_rgba(9,9,11,0.45)] transition-opacity duration-300 sm:aspect-[780/455] sm:w-[min(68vw,780px)]',
                  !isActive && 'opacity-60 hover:opacity-85',
                )}
              >
                <img
                  src={slide.image}
                  alt={slide.alt}
                  loading={index === 0 ? 'eager' : 'lazy'}
                  className="size-full object-cover"
                />
                <div className="absolute inset-0 bg-linear-to-b from-black/35 via-black/15 to-black/75" />

                <div className="absolute inset-x-0 top-5 flex items-center justify-between px-6 text-white">
                  <span className="rounded-full border border-white/20 bg-black/35 px-3 py-1 text-[10px] font-semibold backdrop-blur">
                    {slide.eyebrow}
                  </span>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation()
                      setActive(index)
                      setExpanded(true)
                    }}
                    aria-label={`Inspect ${slide.title}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/35 px-3 py-1 text-[10px] font-semibold text-white backdrop-blur transition-colors hover:bg-black/55"
                  >
                    <Maximize2 className="size-3" />
                    Inspect
                  </button>
                </div>

                <div className="absolute inset-x-5 bottom-5 flex flex-col gap-3 sm:inset-x-6 sm:bottom-6 sm:flex-row sm:items-end sm:justify-between">
                  <motion.div
                    initial={false}
                    animate={{ opacity: isActive ? 1 : 0.7, y: isActive ? 0 : 4 }}
                    className="max-w-[240px] rounded-[16px] border border-white/20 bg-black/45 p-3.5 text-white backdrop-blur-md"
                  >
                    <div className="flex items-center justify-between gap-2 text-[9px] text-white/75">
                      <span>{slide.metricLabel}</span>
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[8px] font-semibold text-white">
                        {slide.metricValue}
                      </span>
                    </div>
                    <svg viewBox="0 0 180 42" className="mt-2 h-8 w-full overflow-visible" aria-hidden="true">
                      <path
                        d="M 0,34 C 24,28 40,14 66,22 C 92,30 112,8 140,16 C 155,20 166,10 180,6"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                      <circle cx="180" cy="6" r="3" fill="#f4b860" />
                    </svg>
                  </motion.div>

                  <div className="max-w-sm text-left sm:text-right">
                    <p className="font-display text-[20px] font-semibold leading-tight tracking-[-0.03em] text-white sm:text-[24px]">
                      {slide.title}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[11px] text-white/80">{slide.summary}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2.5">
          {!reduced ? (
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              aria-label={playing ? 'Pause media carousel' : 'Play media carousel'}
              aria-pressed={!playing}
              className="grid size-9 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-panel"
            >
              {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => goTo(active - 1)}
            aria-label="Previous slide"
            className="grid size-9 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-panel"
          >
            <ChevronLeft className="size-4" />
          </button>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Carousel slides">
            {chapters.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active === index}
                aria-label={`Go to ${item.eyebrow}`}
                onClick={() => goTo(index)}
                className={cn(
                  'h-2 rounded-full transition-all duration-300',
                  active === index ? 'w-7 bg-ink' : 'w-2 bg-zinc-300 hover:bg-zinc-400',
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
      </div>

      <Modal
        open={expanded}
        onClose={() => setExpanded(false)}
        title={chapter.title}
        description={`${chapter.eyebrow} · ${chapter.metricValue}`}
        size="lg"
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-[16px] border border-line bg-zinc-950">
            <img src={chapter.image} alt={chapter.alt} className="w-full object-cover" />
          </div>
          <p className="text-[13px] leading-relaxed text-muted">{chapter.summary}</p>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => goTo(active - 1)}>
                <ChevronLeft className="size-3.5" /> Previous
              </Button>
              <Button variant="secondary" size="sm" onClick={() => goTo(active + 1)}>
                Next <ChevronRight className="size-3.5" />
              </Button>
            </div>
            <Link
              to={chapter.ctaTo}
              onClick={() => setExpanded(false)}
              className={buttonStyles({ size: 'sm' })}
            >
              {chapter.ctaLabel} <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </Modal>
    </section>
  )
}
