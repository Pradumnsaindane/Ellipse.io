import {
  ChevronDown,
  ChevronRight,
  Compass,
  Globe2,
  LayoutDashboard,
  LogOut,
  MailWarning,
  Menu,
  PlusCircle,
  Rss,
  Sparkles,
  X,
} from 'lucide-react'
import gsap from 'gsap'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Avatar } from '@/components/ui/Avatar'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/lib/auth-context'
import { buttonStyles } from '@/lib/buttonStyles'
import { cn } from '@/lib/cn'

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Features', to: '/#features' },
  { label: 'Pricing', to: '/#pricing' },
  { label: 'Reviews', to: '/#reviews' },
  { label: 'Explore', to: '/explore' },
]

const pageItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Publish a startup', to: '/publish', icon: PlusCircle },
  { label: 'Explore startups', to: '/explore', icon: Compass },
  { label: 'AI Copilot', to: '/copilot', icon: Sparkles },
  { label: 'Custom domains', to: '/domains', icon: Globe2 },
  { label: 'Latest updates', to: '/blog', icon: Rss },
]

export function SiteHeader({ variant = 'landing' }: { variant?: 'landing' | 'app' }) {
  const { user, logout, demoMode, emailVerificationRequired, resendVerification } = useAuth()
  const reduced = useReducedMotion()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pagesOpen, setPagesOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const [resending, setResending] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const pagesRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)
  const headerAuraRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    queueMicrotask(() => {
      setMobileOpen(false)
      setPagesOpen(false)
      setUserOpen(false)
    })
  }, [location.pathname, location.hash])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useLayoutEffect(() => {
    const aura = headerAuraRef.current
    if (!aura || variant !== 'landing') return

    gsap.killTweensOf(aura)
    if (scrolled && !reduced) {
      gsap.fromTo(aura, { autoAlpha: 0, xPercent: -32 }, { autoAlpha: 1, duration: 0.35, ease: 'power2.out' })
      gsap.to(aura, {
        xPercent: 42,
        yPercent: 10,
        duration: 3.8,
        repeat: -1,
        yoyo: true,
        ease: 'sine.inOut',
        delay: 0.2,
      })
      return () => gsap.killTweensOf(aura)
    }

    gsap.to(aura, { autoAlpha: 0, duration: 0.25, ease: 'power1.out' })
    return () => gsap.killTweensOf(aura)
  }, [reduced, scrolled, variant])

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Node
      if (pagesRef.current && !pagesRef.current.contains(target)) setPagesOpen(false)
      if (userRef.current && !userRef.current.contains(target)) setUserOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  useEffect(() => {
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    document.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', handleKey)
    }
  }, [mobileOpen])

  const handleResendVerification = async () => {
    setResending(true)
    try {
      await resendVerification()
      toast.success('Verification email sent. Check your inbox.')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not send the email.')
    } finally {
      setResending(false)
    }
  }

  const handleLogout = async () => {
    try {
      await logout()
      toast.success('Signed out.')
    } catch {
      toast.error('Could not sign out. Please try again.')
    } finally {
      setUserOpen(false)
      setMobileOpen(false)
      navigate('/')
    }
  }

  return (
    <header
      className={cn(
        'z-50 w-full',
        variant === 'landing' ? 'fixed inset-x-0 top-3.5' : 'sticky top-0',
      )}
    >
      <div className={variant === 'app' ? 'border-b border-line bg-white/92 backdrop-blur-xl' : 'container-page'}>
        <div
          className={cn(
            'transition-[height,border-color,box-shadow] duration-300',
            variant === 'landing'
              ? cn(
                  'relative isolate rounded-full border bg-white/90 px-3 backdrop-blur-xl sm:px-4',
                  scrolled
                    ? 'h-[54px] border-line shadow-[0_14px_38px_-22px_rgba(9,9,11,0.34)]'
                    : 'h-[62px] border-black/[0.06] shadow-[0_10px_32px_-24px_rgba(9,9,11,0.22)]',
                )
              : 'container-page h-[66px]',
          )}
        >
          {variant === 'landing' ? (
            <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-full" aria-hidden="true">
              <span
                ref={headerAuraRef}
                className="absolute -left-1/4 -top-[95%] h-[290%] w-[55%] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(11,107,122,0.20),rgba(102,165,182,0.12)_36%,rgba(244,184,96,0.11)_58%,transparent_76%)] blur-xl opacity-0"
              />
            </span>
          ) : null}
          <div className="relative z-10 flex h-full w-full items-center justify-between gap-4">
          <Logo onClick={() => setMobileOpen(false)} />

          <nav aria-label="Primary" className="hidden items-center gap-0.5 lg:flex">
            {navItems.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className="rounded-full px-3.5 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-panel hover:text-ink"
              >
                {item.label}
              </Link>
            ))}
            <div className="relative" ref={pagesRef}>
              <button
                type="button"
                onClick={() => setPagesOpen((open) => !open)}
                aria-expanded={pagesOpen}
                aria-haspopup="menu"
                className="flex items-center gap-1 rounded-full px-3.5 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-panel hover:text-ink"
              >
                Pages
                <ChevronDown className={cn('size-3.5 transition-transform', pagesOpen && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {pagesOpen ? (
                  <motion.div
                    role="menu"
                    initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute left-1/2 top-full z-50 mt-2.5 w-56 -translate-x-1/2 rounded-2xl border border-line bg-white p-2 shadow-xl"
                  >
                    {pageItems.map((item) => (
                      <Link
                        key={item.label}
                        to={item.to}
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-muted transition-colors hover:bg-panel hover:text-ink"
                      >
                        <item.icon className="size-4" strokeWidth={1.7} />
                        {item.label}
                      </Link>
                    ))}
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          </nav>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <div className="relative" ref={userRef}>
                <button
                  type="button"
                  onClick={() => setUserOpen((open) => !open)}
                  aria-expanded={userOpen}
                  aria-haspopup="menu"
                  className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-3 transition-colors hover:bg-panel"
                >
                  <Avatar name={user.name} src={user.avatarUrl} size="sm" />
                  <span className="max-w-28 truncate text-[13px] font-medium">{user.name.split(' ')[0]}</span>
                  <ChevronDown className={cn('size-3.5 text-muted transition-transform', userOpen && 'rotate-180')} />
                </button>
                <AnimatePresence>
                  {userOpen ? (
                    <motion.div
                      role="menu"
                      initial={reduced ? false : { opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={reduced ? undefined : { opacity: 0, y: 6, scale: 0.98 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute right-0 top-full z-50 mt-2.5 w-52 rounded-2xl border border-line bg-white p-2 shadow-xl"
                    >
                      <Link
                        to="/dashboard"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-muted hover:bg-panel hover:text-ink"
                      >
                        <LayoutDashboard className="size-4" /> Dashboard
                      </Link>
                      <Link
                        to="/publish"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-muted hover:bg-panel hover:text-ink"
                      >
                        <PlusCircle className="size-4" /> Publish a startup
                      </Link>
                      <Link
                        to="/copilot"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-muted hover:bg-panel hover:text-ink"
                      >
                        <Sparkles className="size-4" /> AI Copilot
                      </Link>
                      <Link
                        to="/domains"
                        role="menuitem"
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-muted hover:bg-panel hover:text-ink"
                      >
                        <Globe2 className="size-4" /> Custom domains
                      </Link>
                      {demoMode ? (
                        <p className="mt-1 border-t border-line px-3 pb-1 pt-2.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
                          Demo account
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="size-4" /> Sign out
                        </button>
                      )}
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-3.5 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-panel hover:text-ink"
                >
                  Log in
                </Link>
                <Link
                  to="/signup?next=/publish"
                  className={buttonStyles({ size: 'sm', className: 'h-10 pl-4 pr-3.5' })}
                >
                  Publish startup
                  <ChevronRight className="size-3.5" />
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            {user ? <Avatar name={user.name} src={user.avatarUrl} size="sm" /> : null}
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              className="grid size-10 place-items-center rounded-full border border-line bg-white text-ink"
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
          </div>
        </div>
      </div>

      {user && emailVerificationRequired && !user.emailVerified && !demoMode ? (
        <div
          className={cn(
            variant === 'app'
              ? 'border-b border-amber-200 bg-amber-50'
              : 'container-page mt-2',
          )}
        >
          <div
            className={cn(
              'flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-4 py-2 text-center text-[11px]',
              variant === 'landing' &&
                'rounded-full border border-amber-200 bg-amber-50/95 shadow-sm backdrop-blur',
            )}
          >
            <MailWarning className="size-3.5 text-amber-700" aria-hidden="true" />
            <span className="text-amber-900">
              Verify your email to publish startups, fund founders, and request help.
            </span>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resending}
              className="font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-950 disabled:opacity-60"
            >
              {resending ? 'Sending…' : 'Resend email'}
            </button>
          </div>
        </div>
      ) : null}

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            id="mobile-menu"
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="container-page mt-2 lg:hidden"
          >
            <div className="rounded-[24px] border border-line bg-white p-3 shadow-xl">
              <nav aria-label="Mobile primary" className="grid gap-1">
                {[
                  ...navItems,
                  { label: 'AI Copilot', to: '/copilot' },
                  { label: 'Custom domains', to: '/domains' },
                  { label: 'FAQ', to: '/#faq' },
                  { label: 'Latest updates', to: '/blog' },
                ].map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-3 text-sm font-medium text-muted hover:bg-panel hover:text-ink"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-3 grid gap-2 border-t border-line pt-3">
                {user ? (
                  <>
                    <Link
                      to="/dashboard"
                      onClick={() => setMobileOpen(false)}
                      className={buttonStyles({ variant: 'secondary', size: 'md' })}
                    >
                      <LayoutDashboard className="size-4" /> Dashboard
                    </Link>
                    <Link
                      to="/publish"
                      onClick={() => setMobileOpen(false)}
                      className={buttonStyles({ size: 'md' })}
                    >
                      <PlusCircle className="size-4" /> Publish a startup
                    </Link>
                    {demoMode ? (
                      <p className="py-2 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-subtle">
                        Demo account
                      </p>
                    ) : (
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="size-4" /> Sign out
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className={buttonStyles({ variant: 'secondary', size: 'md' })}
                    >
                      Log in
                    </Link>
                    <Link
                      to="/signup?next=/publish"
                      onClick={() => setMobileOpen(false)}
                      className={buttonStyles({ size: 'md' })}
                    >
                      <PlusCircle className="size-4" /> Publish your startup
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  )
}
