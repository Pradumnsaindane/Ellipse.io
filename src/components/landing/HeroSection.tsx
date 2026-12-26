import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Check,
  Compass,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import logo from '@/assets/ellipse-logo.png'
import founderPortrait from '@/assets/people/portrait-woman.jpg'
import teamPhoto from '@/assets/people/team.jpg'
import verifyPhoto from '@/assets/people/woman-1.jpg'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'

interface HeroScreen {
  id: string
  label: string
  render: () => React.ReactNode
}

const screens: HeroScreen[] = [
  {
    id: 'copilot',
    label: 'AI Copilot',
    render: () => (
      <div className="flex h-full flex-col justify-between bg-[#fafafa] p-4 text-left text-ink">
        <div>
          <div className="flex items-center justify-between text-[9px] font-semibold text-subtle">
            <span>9:41</span>
            <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[8px] font-semibold text-brand">
              Copilot
            </span>
          </div>
          <div className="mt-4 flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-[9px] bg-ink text-white">
              <Sparkles className="size-3.5" />
            </span>
            <div>
              <p className="text-[11px] font-semibold leading-none">Workspace signals</p>
              <p className="mt-0.5 text-[8.5px] text-subtle">Nimbus Labs · Seed</p>
            </div>
          </div>
          <div className="mt-4 rounded-[16px] border border-line bg-white p-3">
            <p className="text-[9px] font-semibold text-ink">Readiness check</p>
            <div className="mt-2 space-y-2">
              {[
                'Problem & model published',
                '34% of $2.5m round raised',
                '2 open help offers to reply',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2 text-[9px] text-muted">
                  <span className="grid size-4 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                    <Check className="size-2.5" />
                  </span>
                  <span className="truncate">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="rounded-[14px] bg-ink px-3 py-2.5 text-center text-[10px] font-semibold text-white">
          Analyze workspace
        </div>
      </div>
    ),
  },
  {
    id: 'profile',
    label: 'Startup profile',
    render: () => (
      <div className="relative flex h-full flex-col bg-white text-left text-ink">
        <div className="relative h-[44%] overflow-hidden bg-zinc-900">
          <img
            src={founderPortrait}
            alt="Founder building on Ellipse"
            className="size-full object-cover object-[center_20%]"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/25 to-black/10" />
          <div className="absolute inset-x-4 top-3 flex items-center justify-between text-[9px] font-semibold text-white/85">
            <span>9:41</span>
            <span className="rounded-full bg-white/15 px-2 py-0.5 text-[8px] backdrop-blur">
              Seed · AI &amp; ML
            </span>
          </div>
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="font-display text-[17px] font-semibold leading-tight tracking-[-0.03em]">
              Nimbus Labs
            </p>
            <p className="mt-0.5 text-[9.5px] text-white/80">
              AI control plane for cloud costs
            </p>
          </div>
        </div>

        <div className="-mt-3 flex flex-1 flex-col justify-between rounded-t-[20px] bg-white p-4">
          <div className="space-y-2.5">
            <div>
              <p className="text-[9px] font-medium text-subtle">Founder</p>
              <div className="mt-1 rounded-full border border-line px-3 py-2 text-[10px] font-medium text-ink">
                Maya Chen · San Francisco
              </div>
            </div>
            <div>
              <p className="text-[9px] font-medium text-subtle">Traction</p>
              <div className="mt-1 rounded-full border border-line px-3 py-2 text-[10px] font-medium text-ink">
                $310K ARR · 118% NRR
              </div>
            </div>
            <div>
              <p className="text-[9px] font-medium text-subtle">Funding goal</p>
              <div className="mt-1 rounded-full border border-line px-3 py-2 text-[10px] font-medium text-ink">
                $2,500,000 USD
              </div>
            </div>
          </div>
          <div className="mt-3 rounded-full bg-ink/85 py-2.5 text-center text-[10px] font-semibold text-white">
            Public profile
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'welcome',
    label: 'Founder access',
    render: () => (
      <div className="relative flex h-full flex-col bg-white text-left text-ink">
        <div className="relative h-[42%] overflow-hidden bg-[#0b141c]">
          <img
            src={teamPhoto}
            alt="Founders collaborating on Ellipse"
            className="size-full object-cover opacity-80"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/45 to-black/25" />
          <div className="absolute inset-x-4 top-3 flex items-center justify-between text-[9.5px] font-semibold text-white/90">
            <span>9:41</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2 py-0.5 text-[8px] backdrop-blur">
              <img src={logo} alt="" className="size-2.5 invert" />
              Ellipse
            </span>
          </div>
          <div className="absolute bottom-5 left-5 right-5 text-white">
            <p className="font-display text-[21px] font-semibold leading-tight tracking-[-0.04em]">
              Welcome Back!
            </p>
            <p className="mt-1 text-[10px] text-white/75">
              Sign in to continue your startup journey
            </p>
          </div>
        </div>

        <div className="-mt-3 flex flex-1 flex-col justify-between rounded-t-[22px] bg-white p-5">
          <div className="space-y-3">
            <div>
              <p className="text-[9.5px] font-medium text-ink">Founder email</p>
              <div className="mt-1 flex items-center gap-2 rounded-full border border-line px-3.5 py-2.5 text-[10px] text-subtle">
                <Mail className="size-3 shrink-0 text-subtle" />
                <span>maya@ellipse.dev</span>
              </div>
            </div>
            <div>
              <p className="text-[9.5px] font-medium text-ink">Password</p>
              <div className="mt-1 flex items-center justify-between rounded-full border border-line px-3.5 py-2.5 text-[10px] text-subtle">
                <span className="inline-flex items-center gap-2">
                  <LockKeyhole className="size-3 shrink-0 text-subtle" />
                  ••••••••••••
                </span>
                <span className="text-[8.5px] font-medium text-brand">Verified</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[8.5px] text-muted">
              <span>Remember workspace</span>
              <span className="font-medium text-ink underline">Forgot password?</span>
            </div>
            <div className="rounded-full bg-ink py-2.5 text-center text-[10.5px] font-semibold text-white">
              Open workspace
            </div>
          </div>

          <div className="mt-3">
            <div className="flex items-center gap-2 text-[8px] text-subtle">
              <span className="h-px flex-1 bg-line" />
              <span>Or jump to</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <div className="flex items-center justify-center gap-1 rounded-full border border-line py-2 text-[9px] font-semibold text-ink">
                <Compass className="size-3 text-brand" />
                Explore
              </div>
              <div className="flex items-center justify-center gap-1 rounded-full border border-line py-2 text-[9px] font-semibold text-ink">
                <Sparkles className="size-3 text-brand" />
                Copilot
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: 'funding',
    label: 'Funding round',
    render: () => (
      <div className="flex h-full flex-col justify-between bg-[#fafafa] p-4 text-left text-ink">
        <div>
          <div className="flex items-center justify-between text-[9px] font-semibold text-subtle">
            <span>9:41</span>
            <span>Seed Round</span>
          </div>
          <div className="mt-3 rounded-[16px] bg-[#16181c] p-3.5 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[9.5px] font-semibold">
                <img src={logo} alt="" className="size-3 invert" />
                Ellipse
              </span>
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-[7.5px] font-semibold">
                34% funded
              </span>
            </div>
            <p className="mt-4 font-display text-[20px] font-semibold leading-none tracking-[-0.04em]">
              $845,000
            </p>
            <p className="mt-1 text-[8.5px] text-white/60">of $2,500,000 goal</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
              <div className="h-full w-[34%] rounded-full bg-accent" />
            </div>
          </div>

          <div className="mt-3 space-y-2">
            <div className="rounded-[12px] border border-line bg-white px-3 py-2.5">
              <p className="text-[8px] font-medium text-subtle">Recent commitment</p>
              <div className="mt-1 flex items-center justify-between text-[9.5px] font-semibold">
                <span>Arjun Patel</span>
                <span className="text-emerald-600">+$450,000</span>
              </div>
            </div>
            <div className="rounded-[12px] border border-line bg-white px-3 py-2.5">
              <p className="text-[8px] font-medium text-subtle">Recent commitment</p>
              <div className="mt-1 flex items-center justify-between text-[9.5px] font-semibold">
                <span>Lena Ortiz</span>
                <span className="text-emerald-600">+$275,000</span>
              </div>
            </div>
          </div>
        </div>
        <div className="rounded-full bg-ink py-2.5 text-center text-[10px] font-semibold text-white">
          Fund this startup
        </div>
      </div>
    ),
  },
  {
    id: 'verify',
    label: 'Email verification',
    render: () => (
      <div className="relative flex h-full flex-col bg-white text-left text-ink">
        <div className="relative h-[42%] overflow-hidden bg-zinc-900">
          <img
            src={verifyPhoto}
            alt="Founder email verification"
            className="size-full object-cover object-top"
          />
          <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/35 to-black/15" />
          <div className="absolute bottom-4 left-4 right-4 text-white">
            <p className="font-display text-[17px] font-semibold leading-tight">
              Confirm It&rsquo;s Really You.
            </p>
            <p className="mt-1 text-[8.5px] text-white/75">
              Verify your founder address to publish live.
            </p>
          </div>
        </div>
        <div className="-mt-3 flex flex-1 flex-col justify-between rounded-t-[20px] bg-white p-4">
          <div className="mt-2 grid grid-cols-4 gap-2">
            {['5', '6', '2', '•'].map((digit, index) => (
              <div
                key={index}
                className="grid aspect-square place-items-center rounded-[12px] border border-line bg-panel font-display text-[16px] font-semibold text-ink"
              >
                {digit}
              </div>
            ))}
          </div>
          <div className="flex items-center justify-center gap-1.5 text-[9px] text-emerald-700">
            <ShieldCheck className="size-3.5" />
            <span>Single-use token active</span>
          </div>
          <div className="rounded-full bg-ink py-2.5 text-center text-[10px] font-semibold text-white">
            Verify &amp; publish
          </div>
        </div>
      </div>
    ),
  },
]

const AUTOPLAY_MS = 5000

export function HeroSection() {
  const reduced = useReducedMotion()
  const [active, setActive] = useState(2)
  const [hovered, setHovered] = useState(false)
  const sectionRef = useRef<HTMLElement>(null)
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  })
  const showcaseY = useTransform(scrollYProgress, [0, 1], [0, -28])

  useEffect(() => {
    if (reduced || hovered) return
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % screens.length)
    }, AUTOPLAY_MS)
    return () => window.clearInterval(timer)
  }, [hovered, reduced])

  const getOffset = (index: number) => {
    let delta = index - active
    const half = Math.floor(screens.length / 2)
    if (delta > half) delta -= screens.length
    if (delta < -half) delta += screens.length
    return delta
  }

  return (
    <section ref={sectionRef} className="relative overflow-hidden pt-[126px] sm:pt-[148px]">
      <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-[#f3f4f6] via-[#fafafa] to-white" />
      <div className="hero-speckle pointer-events-none absolute inset-x-0 top-14 h-[460px] opacity-65" />

      <div className="container-page relative z-10">
        <div className="mx-auto flex max-w-[740px] flex-col items-center text-center">
          <motion.div
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          >
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-3.5 py-1.5 text-[11px] font-semibold text-ink shadow-[0_1px_0_rgba(9,9,11,0.04)] transition-colors hover:border-zinc-300"
            >
              <Sparkles className="size-3 text-brand" />
              The Ellipse Startup Ecosystem
              <ArrowUpRight className="size-3 text-subtle" />
            </Link>
          </motion.div>

          <h1 className="mt-6 text-balance text-[42px] font-semibold leading-[1.04] tracking-[-0.045em] sm:text-[58px] lg:text-[64px]">
            <motion.span
              className="block"
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            >
              Publish Startups Quickly
            </motion.span>
            <motion.span
              className="block"
              initial={reduced ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            >
              And Build Real Momentum
            </motion.span>
          </h1>

          <motion.p
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="mt-5 max-w-[560px] text-pretty text-[15px] leading-[1.75] text-muted sm:text-[17px]"
          >
            Manage everything from your startup story to investor commitments and growth analytics in
            one clean workspace. Stay visible, backed, and on schedule.
          </motion.p>

          <motion.div
            initial={reduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.26, ease: [0.16, 1, 0.3, 1] }}
            className="mt-7 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row"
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
              <TrendingUp className="size-4 text-brand" />
            </Link>
          </motion.div>

          <motion.p
            initial={reduced ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.34 }}
            className="mt-5 inline-flex items-center gap-1.5 text-[10.5px] font-medium text-subtle"
          >
            <BadgeCheck className="size-3.5 text-brand" />
            Verified founders · Real funding rounds · Interactive workspace
          </motion.p>
        </div>
      </div>

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 26 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
        style={reduced ? undefined : { y: showcaseY }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="relative z-10 mt-12 pb-4 sm:mt-14"
      >
        <div className="relative mx-auto h-[500px] max-w-[1380px] overflow-hidden sm:h-[580px] lg:h-[630px]">
          {screens.map((screen, index) => {
            const offset = getOffset(index)
            const absOffset = Math.abs(offset)
            const isCenter = offset === 0

            return (
              <motion.button
                key={screen.id}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show ${screen.label} phone preview`}
                aria-pressed={isCenter}
                animate={
                  reduced
                    ? {
                        x: `${offset * 105}%`,
                        scale: isCenter ? 1 : absOffset === 1 ? 0.88 : 0.76,
                        opacity: isCenter ? 1 : absOffset === 1 ? 0.96 : 0.82,
                      }
                    : {
                        x: `${offset * 106}%`,
                        y: isCenter ? 0 : absOffset === 1 ? 36 : 74,
                        scale: isCenter ? 1 : absOffset === 1 ? 0.88 : 0.76,
                        opacity: isCenter ? 1 : absOffset === 1 ? 0.96 : 0.82,
                      }
                }
                transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                style={{ zIndex: 20 - absOffset * 5 }}
                className={cn(
                  'absolute left-1/2 top-2 -ml-[128px] h-[470px] w-[256px] cursor-pointer overflow-hidden rounded-[30px] border border-black/10 bg-white shadow-[0_32px_90px_-42px_rgba(9,9,11,0.52)] outline-none focus-visible:ring-2 focus-visible:ring-brand sm:-ml-[144px] sm:h-[545px] sm:w-[288px] lg:-ml-[152px] lg:h-[590px] lg:w-[304px]',
                  isCenter && 'ring-1 ring-black/[0.08]',
                )}
              >
                {screen.render()}
              </motion.button>
            )
          })}

          <Link
            to="/explore"
            className="absolute right-[6%] top-[48%] z-30 hidden items-center gap-2 rounded-full bg-ink px-4 py-2.5 text-[11.5px] font-semibold text-white shadow-xl transition-transform hover:-translate-y-0.5 lg:inline-flex"
          >
            <Sparkles className="size-3.5 text-accent" />
            Explore Startups
            <ArrowUpRight className="size-3.5" />
          </Link>
        </div>

        <div
          className="mt-5 flex items-center justify-center gap-2"
          role="tablist"
          aria-label="Hero phone screen switcher"
        >
          {screens.map((screen, index) => {
            const selected = index === active
            return (
              <button
                key={screen.id}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-label={screen.label}
                onClick={() => setActive(index)}
                className={cn(
                  'h-2.5 rounded-full transition-all duration-300',
                  selected ? 'w-7 bg-ink' : 'w-2.5 bg-zinc-300 hover:bg-zinc-400',
                )}
              />
            )
          })}
        </div>
      </motion.div>
    </section>
  )
}
