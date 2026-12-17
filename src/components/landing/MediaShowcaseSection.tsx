import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Film,
  Maximize2,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import bannerPeople from '@/assets/landing/banner-people.jpg'
import carouselMain from '@/assets/landing/carousel-main.jpg'
import featureChart from '@/assets/landing/feature-chart.jpg'
import featureTransactions from '@/assets/landing/feature-transactions.jpg'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Reveal } from '@/components/ui/Reveal'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'

interface MediaChapter {
  id: string
  timecode: string
  eyebrow: string
  title: string
  summary: string
  metricLabel: string
  metricValue: string
  image: string
  alt: string
  ctaLabel: string
  ctaTo: string
}

const chapters: MediaChapter[] = [
  {
    id: 'launch',
    timecode: '00:00 — 00:15',
    eyebrow: 'Chapter 01 · Founder launch',
    title: 'Publish a credible startup story in minutes.',
    summary:
      'Turn your pitch deck, traction notes, and funding target into a structured profile built for serious conversations.',
    metricLabel: 'Profile readiness',
    metricValue: '5 guided steps',
    image: carouselMain,
    alt: 'Founders collaborating around the Ellipse product workspace',
    ctaLabel: 'Publish your startup',
    ctaTo: '/publish',
  },
  {
    id: 'telemetry',
    timecode: '00:15 — 00:30',
    eyebrow: 'Chapter 02 · Growth telemetry',
    title: 'See funding momentum and backer trends cleanly.',
    summary:
      'Cumulative commitment curves, per-period deltas, and startup allocation breakdowns calculated directly from your records.',
    metricLabel: 'Analytics views',
    metricValue: '30d · 90d · 1y · All',
    image: featureChart,
    alt: 'Ellipse performance chart and currency analytics view',
    ctaLabel: 'Open dashboard',
    ctaTo: '/dashboard',
  },
  {
    id: 'transactions',
    timecode: '00:30 — 00:45',
    eyebrow: 'Chapter 03 · Capital & help flow',
    title: 'Track every investor commitment and help offer.',
    summary:
      'Structured offers of mentorship, partnerships, and customer introductions land alongside your round activity.',
    metricLabel: 'Transaction ledger',
    metricValue: 'Atomic & audited',
    image: featureTransactions,
    alt: 'Ellipse transactions and funding ledger presentation',
    ctaLabel: 'Explore startups',
    ctaTo: '/explore',
  },
  {
    id: 'network',
    timecode: '00:45 — 01:00',
    eyebrow: 'Chapter 04 · Ecosystem scale',
    title: 'Move faster with AI signals and custom domains.',
    summary:
      'Inspect workspace recommendations in Copilot and prepare custom domains under the Advanced plan.',
    metricLabel: 'Annual plans',
    metricValue: '$199 & $999 / yr',
    image: bannerPeople,
    alt: 'Founders reviewing their startup profile on Ellipse',
    ctaLabel: 'Explore Copilot',
    ctaTo: '/copilot',
  },
]

const CHAPTER_MS = 5200

export function MediaShowcaseSection() {
  const reduced = useReducedMotion()
  const [active, setActive] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hovered, setHovered] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const isRunning = playing && !hovered && !expanded && !reduced

  const step = useCallback((delta: number) => {
    setActive((current) => (current + delta + chapters.length) % chapters.length)
  }, [])

  useEffect(() => {
    if (!isRunning) return
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % chapters.length)
    }, CHAPTER_MS)
    return () => window.clearInterval(timer)
  }, [isRunning])

  const chapter = chapters[active]

  return (
    <section id="media" className="container-page scroll-mt-28 pt-24 sm:pt-32">
      <Reveal className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
            <Film className="size-3 text-brand" />
            Product reel
          </span>
          <h2 className="mt-4 text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.045em] sm:text-[46px]">
            Maximize Your Startup Momentum
          </h2>
          <p className="mt-3 max-w-xl text-[14px] leading-[1.8] text-muted sm:text-[15px]">
            Explore each chapter of the platform reel — from publishing your story to tracking live
            commitments and preparing for scale.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          {!reduced ? (
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              aria-pressed={!playing}
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-2 text-[11px] font-semibold text-ink transition-colors hover:bg-panel"
            >
              {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
              {playing ? 'Pause reel' : 'Play reel'}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous chapter"
            className="grid size-9 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-panel"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next chapter"
            className="grid size-9 place-items-center rounded-full border border-line bg-white text-ink transition-colors hover:bg-panel"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </Reveal>

      <Reveal className="mt-8" delay={70}>
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="overflow-hidden rounded-[28px] border border-line bg-[#0b1014] text-white shadow-[0_36px_90px_-52px_rgba(9,9,11,0.65)]"
        >
          <div className="grid lg:grid-cols-[1.35fr_0.65fr]">
            <div className="relative aspect-[16/10] overflow-hidden bg-zinc-950 lg:aspect-auto lg:min-h-[450px]">
              <AnimatePresence initial={false}>
                <motion.div
                  key={chapter.id}
                  initial={reduced ? false : { opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0"
                >
                  <img
                    src={chapter.image}
                    alt={chapter.alt}
                    className="size-full object-cover"
                  />
                  <div className="absolute inset-0 bg-linear-to-t from-[#070d12]/90 via-[#070d12]/25 to-[#070d12]/35" />
                </motion.div>
              </AnimatePresence>

              <div className="relative z-10 flex h-full flex-col justify-between p-5 sm:p-7">
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/85 backdrop-blur">
                    <span
                      className={cn(
                        'size-1.5 rounded-full',
                        isRunning ? 'bg-emerald-400' : 'bg-amber-400',
                      )}
                    />
                    {chapter.timecode}
                  </span>
                  <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    aria-label="Expand media view"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/40 px-3 py-1.5 text-[10px] font-semibold text-white/85 backdrop-blur transition-colors hover:bg-black/60"
                  >
                    <Maximize2 className="size-3" />
                    Inspect
                  </button>
                </div>

                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div className="max-w-lg">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-accent">
                      {chapter.eyebrow}
                    </p>
                    <h3 className="mt-2 font-display text-[24px] font-semibold leading-[1.1] tracking-[-0.04em] text-white sm:text-[32px]">
                      {chapter.title}
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-white/75">
                      {chapter.summary}
                    </p>
                  </div>

                  <div className="shrink-0 rounded-[14px] border border-white/15 bg-black/45 px-4 py-3 backdrop-blur">
                    <p className="text-[8.5px] font-semibold uppercase tracking-[0.14em] text-white/55">
                      {chapter.metricLabel}
                    </p>
                    <p className="mt-1 font-display text-[17px] font-semibold leading-none tracking-[-0.03em] text-white">
                      {chapter.metricValue}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between border-t border-white/10 bg-[#0d141a] p-5 sm:p-6 lg:border-l lg:border-t-0">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/50">
                    Chapters
                  </p>
                  <span className="text-[10px] tabular-nums text-white/45">
                    {String(active + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="mt-3 space-y-2" role="tablist" aria-label="Product reel chapters">
                  {chapters.map((item, index) => {
                    const selected = index === active
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActive(index)}
                        className={cn(
                          'relative w-full overflow-hidden rounded-[14px] border p-3.5 text-left transition-colors',
                          selected
                            ? 'border-white/25 bg-white/[0.09]'
                            : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]',
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-semibold text-white/60">
                            {String(index + 1).padStart(2, '0')}
                          </span>
                          <span className="text-[9px] tabular-nums text-white/40">
                            {item.timecode}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] font-semibold text-white">{item.title}</p>
                        {selected ? (
                          <div className="mt-2.5 h-0.5 w-full overflow-hidden rounded-full bg-white/15">
                            <span
                              key={`${active}-${isRunning}`}
                              className="block h-full rounded-full bg-accent"
                              style={{
                                animation: isRunning
                                  ? `media-chapter-progress ${CHAPTER_MS}ms linear forwards`
                                  : undefined,
                                width: isRunning ? undefined : '100%',
                              }}
                            />
                          </div>
                        ) : null}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                <span className="inline-flex items-center gap-1.5 text-[10px] text-white/55">
                  <Sparkles className="size-3 text-accent" />
                  Illustrative media reel
                </span>
                <Link
                  to={chapter.ctaTo}
                  className={buttonStyles({
                    size: 'sm',
                    className: 'bg-white text-ink hover:bg-white/90',
                  })}
                >
                  {chapter.ctaLabel}
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      <Modal
        open={expanded}
        onClose={() => setExpanded(false)}
        title={chapter.title}
        description={`${chapter.eyebrow} · ${chapter.timecode}`}
        size="lg"
      >
        <div className="space-y-4">
          <div className="overflow-hidden rounded-[16px] border border-line bg-zinc-950">
            <img src={chapter.image} alt={chapter.alt} className="w-full object-cover" />
          </div>
          <p className="text-[13px] leading-relaxed text-muted">{chapter.summary}</p>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              <Button variant="secondary" size="sm" onClick={() => step(-1)}>
                <ChevronLeft className="size-3.5" /> Previous
              </Button>
              <Button variant="secondary" size="sm" onClick={() => step(1)}>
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

      <style>{`
        @keyframes media-chapter-progress {
          from { width: 0%; }
          to { width: 100%; }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes media-chapter-progress { from { width: 100%; } to { width: 100%; } }
        }
      `}</style>
    </section>
  )
}
