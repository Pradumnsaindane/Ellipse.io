import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Pause,
  Play,
  Sparkles,
  Users,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { Link } from 'react-router-dom'
import {
  ProductPreview,
  type PreviewVariant,
} from '@/components/showcase/ProductPreview'
import { Logo } from '@/components/ui/Logo'
import { cn } from '@/lib/cn'

interface Slide {
  variant: PreviewVariant
  eyebrow: string
  title: string
  description: string
  icon: typeof BarChart3
  proof: string
}

const slides: Slide[] = [
  {
    variant: 'overview',
    eyebrow: 'Founder workspace',
    title: 'Run your startup from one calm place.',
    description:
      'Funding, backers, help requests, and the next milestone — together in a workspace built for momentum.',
    icon: CircleDollarSign,
    proof: '$845k raised',
  },
  {
    variant: 'growth',
    eyebrow: 'Growth analytics',
    title: 'See what is working before you scale it.',
    description:
      'Revenue, acquisition, and retention signals that turn a hunch into a decision your team can act on.',
    icon: BarChart3,
    proof: '18.2% MRR',
  },
  {
    variant: 'investors',
    eyebrow: 'Investor discovery',
    title: 'Turn discovery into real conviction.',
    description:
      'Explore ambitious teams, understand their traction, and keep every conversation moving in one pipeline.',
    icon: Users,
    proof: '24 conversations',
  },
  {
    variant: 'funding',
    eyebrow: 'Funding momentum',
    title: 'Keep every commitment in view.',
    description:
      'Share the round, track momentum, and give backers the clarity they need to say yes with confidence.',
    icon: BadgeCheck,
    proof: '60% to target',
  },
  {
    variant: 'copilot',
    eyebrow: 'Business copilot',
    title: 'Ask better questions of your data.',
    description:
      'Workspace-aware signals point to the next highest-leverage move — without another dashboard to maintain.',
    icon: Sparkles,
    proof: '3 clear signals',
  },
]

const AUTOPLAY_MS = 5600

export function AuthShowcase({ compact = false }: { compact?: boolean }) {
  const reducedMotion = useReducedMotion()
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [hoverPaused, setHoverPaused] = useState(false)
  const [userPaused, setUserPaused] = useState(false)
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== 'undefined' && document.visibilityState !== 'visible',
  )
  const pointerStartX = useRef<number | null>(null)

  const isPaused = hoverPaused || userPaused || tabHidden || Boolean(reducedMotion)

  const goTo = useCallback(
    (next: number, nextDirection?: number) => {
      setIndex((current) => {
        const clamped = ((next % slides.length) + slides.length) % slides.length
        setDirection(nextDirection ?? (clamped >= current ? 1 : -1))
        return clamped
      })
    },
    [],
  )

  const advance = useCallback((step: number) => {
    setDirection(step)
    setIndex((current) => (current + step + slides.length) % slides.length)
  }, [])

  useEffect(() => {
    if (isPaused) return
    const timer = window.setInterval(() => {
      setDirection(1)
      setIndex((current) => (current + 1) % slides.length)
    }, AUTOPLAY_MS)
    return () => window.clearInterval(timer)
  }, [isPaused])

  useEffect(() => {
    const handleVisibility = () => setTabHidden(document.visibilityState !== 'visible')
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [])

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      advance(1)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      advance(-1)
    }
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    pointerStartX.current = event.clientX
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (pointerStartX.current === null) return
    const delta = event.clientX - pointerStartX.current
    pointerStartX.current = null
    if (Math.abs(delta) > 48) {
      advance(delta < 0 ? 1 : -1)
    }
  }

  const slide = slides[index]
  const slideVariants = {
    enter: (delta: number) => ({
      opacity: 0,
      x: reducedMotion ? 0 : delta > 0 ? 34 : -34,
      scale: reducedMotion ? 1 : 0.985,
    }),
    center: { opacity: 1, x: 0, scale: 1 },
    exit: (delta: number) => ({
      opacity: 0,
      x: reducedMotion ? 0 : delta > 0 ? -34 : 34,
      scale: reducedMotion ? 1 : 0.985,
    }),
  }

  return (
    <div
      className={cn(
        'relative flex h-full flex-col overflow-hidden text-white select-none',
        compact ? 'rounded-[24px] px-5 py-5' : 'px-8 py-7 xl:px-10',
      )}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      role="region"
      aria-roledescription="carousel"
      aria-label="Ellipse product previews"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_10%,rgba(11,107,122,0.55),transparent_42%),radial-gradient(circle_at_88%_82%,rgba(244,184,96,0.16),transparent_38%)]" />
      <div className="bg-grid-soft pointer-events-none absolute inset-0 opacity-[0.07]" />
      <div className="aurora-blob pointer-events-none absolute -left-24 top-1/4 size-[420px] rounded-full bg-brand/25 blur-[100px]" />

      <div className="relative flex items-center justify-between gap-2">
        <Logo textClassName="text-white" imageClassName="invert" />
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.13em] text-white/75">
          <span
            className={cn(
              'size-1.5 rounded-full',
              isPaused ? 'bg-amber-400' : 'bg-emerald-400',
            )}
          />
          {userPaused ? 'Slideshow paused' : 'Product tour'}
        </span>
      </div>

      <div className={cn('relative flex flex-1 flex-col', compact ? 'mt-5' : 'mt-7')}>
        <div className={cn('grid items-start', compact ? 'min-h-[136px]' : 'min-h-[178px]')}>
          <AnimatePresence custom={direction} initial={false}>
            <motion.div
              key={`copy-${slide.variant}`}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reducedMotion ? 0 : 0.48, ease: [0.16, 1, 0.3, 1] }}
              className="col-start-1 row-start-1 max-w-[520px]"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/75">
                  <slide.icon className="size-3" />
                  {slide.eyebrow}
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-1 text-[8.5px] font-medium text-white/55">
                  {slide.proof}
                </span>
              </div>
              <h2
                className={cn(
                  'mt-3 text-balance font-display font-semibold leading-[1.04] tracking-[-0.045em] text-white',
                  compact ? 'text-[24px]' : 'text-[32px] xl:text-[38px]',
                )}
              >
                {slide.title}
              </h2>
              <p
                className={cn(
                  'mt-2 max-w-[440px] text-pretty leading-[1.65] text-white/65',
                  compact ? 'text-[11px]' : 'text-[12.5px]',
                )}
              >
                {slide.description}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className={cn('relative grid items-start', compact ? 'mt-4' : 'mt-5')}>
          <AnimatePresence custom={direction} initial={false}>
            <motion.div
              key={`preview-${slide.variant}`}
              custom={direction}
              variants={slideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: reducedMotion ? 0 : 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="col-start-1 row-start-1"
            >
              <ProductPreview
                variant={slide.variant}
                compact={compact}
                footerLinkTo="/explore"
                footerLinkLabel="Explore live startups"
                className={cn(
                  'mx-auto w-full shadow-[0_50px_110px_-42px_rgba(0,0,0,0.8)]',
                  compact ? 'max-w-[420px]' : 'max-w-[560px]',
                )}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="relative mt-auto flex items-center justify-between gap-4 pt-5">
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Product preview slides">
            {slides.map((item, itemIndex) => (
              <button
                key={item.variant}
                type="button"
                role="tab"
                aria-selected={itemIndex === index}
                aria-label={`${item.eyebrow}: ${item.title}`}
                onClick={() => goTo(itemIndex)}
                className={cn(
                  'relative h-1.5 overflow-hidden rounded-full transition-all duration-300',
                  itemIndex === index ? 'w-9 bg-white/25' : 'w-1.5 bg-white/25 hover:bg-white/45',
                )}
              >
                {itemIndex === index ? (
                  <span
                    key={`${index}-${isPaused}`}
                    className="absolute inset-y-0 left-0 rounded-full bg-white"
                    style={{
                      animation: isPaused
                        ? undefined
                        : `showcase-progress ${AUTOPLAY_MS}ms linear forwards`,
                      width: isPaused ? '100%' : undefined,
                    }}
                  />
                ) : null}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <span className="mr-1 hidden text-[9px] font-medium tabular-nums text-white/45 sm:inline">
              {String(index + 1).padStart(2, '0')} / {String(slides.length).padStart(2, '0')}
            </span>
            {!reducedMotion ? (
              <button
                type="button"
                onClick={() => setUserPaused((value) => !value)}
                aria-label={userPaused ? 'Resume slideshow' : 'Pause slideshow'}
                aria-pressed={userPaused}
                className="grid size-7 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/75 transition-colors hover:border-white/30 hover:text-white"
              >
                {userPaused ? <Play className="size-3" /> : <Pause className="size-3" />}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => advance(-1)}
              aria-label="Previous product preview"
              className="grid size-7 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/75 transition-colors hover:border-white/30 hover:text-white"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() => advance(1)}
              aria-label="Next product preview"
              className="grid size-7 place-items-center rounded-full border border-white/15 bg-white/[0.06] text-white/75 transition-colors hover:border-white/30 hover:text-white"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="relative mt-5 hidden items-center justify-between border-t border-white/10 pt-4 lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="grid size-7 place-items-center rounded-full bg-white/10 text-[9px] font-semibold text-white/80">
            MC
          </span>
          <div>
            <p className="text-[10px] font-semibold text-white">Maya Chen</p>
            <p className="text-[8px] text-white/45">Founder, Nimbus Labs</p>
          </div>
          <BadgeCheck className="size-3.5 text-emerald-400" aria-label="Verified founder" />
        </div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/65 transition-colors hover:text-white"
        >
          Explore the ecosystem <ArrowRight className="size-3" />
        </Link>
      </div>

      <style>{`
        @keyframes showcase-progress {
          from { width: 0%; }
          to { width: 100%; }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes showcase-progress { from { width: 100%; } to { width: 100%; } }
        }
      `}</style>
    </div>
  )
}
