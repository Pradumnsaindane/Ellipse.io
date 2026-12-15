import {
  ChevronDown,
  Compass,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Rss,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Avatar } from '@/components/ui/Avatar'
import { buttonStyles } from '@/lib/buttonStyles'
import { Logo } from '@/components/ui/Logo'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/cn'

const navItems = [
  { label: 'Home', to: '/' },
  { label: 'Explore', to: '/explore' },
  { label: 'Features', to: '/#features' },
  { label: 'Pricing', to: '/#pricing' },
  { label: 'Reviews', to: '/#reviews' },
]

const pageItems = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { label: 'Publish a startup', to: '/publish', icon: PlusCircle },
  { label: 'Explore startups', to: '/explore', icon: Compass },
  { label: 'Latest updates', to: '/blog', icon: Rss },
]

export function SiteHeader({ variant = 'landing' }: { variant?: 'landing' | 'app' }) {
  const { user, logout, demoMode } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [pagesOpen, setPagesOpen] = useState(false)
  const [userOpen, setUserOpen] = useState(false)
  const pagesRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    queueMicrotask(() => {
      setMobileOpen(false)
      setPagesOpen(false)
      setUserOpen(false)
    })
  }, [location.pathname, location.hash])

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
        variant === 'landing' ? 'fixed inset-x-0 top-3' : 'sticky top-0',
      )}
    >
      <div className={variant === 'app' ? 'border-b border-line bg-white/90 backdrop-blur-xl' : 'container-page'}>
        <div
          className={cn(
            'flex items-center justify-between gap-4',
            variant === 'landing'
              ? 'h-[62px] rounded-full border border-line/80 bg-white/85 px-3 shadow-[0_10px_40px_-20px_rgba(9,9,11,0.25)] backdrop-blur-xl sm:px-4'
              : 'container-page h-16',
          )}
        >
          <Logo onClick={() => setMobileOpen(false)} />

          <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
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
              {pagesOpen ? (
                <div
                  role="menu"
                  className="absolute left-1/2 top-full z-50 mt-2 w-56 -translate-x-1/2 rounded-2xl border border-line bg-white p-2 shadow-xl"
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
                </div>
              ) : null}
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
                {userOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 top-full z-50 mt-2 w-52 rounded-2xl border border-line bg-white p-2 shadow-xl"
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
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-3.5 py-2 text-[13px] font-medium text-muted transition-colors hover:bg-panel hover:text-ink"
                >
                  Log in
                </Link>
                <Link to="/signup?next=/publish" className={buttonStyles({ size: 'sm', className: 'pl-4 pr-3' })}>
                  Publish startup
                  <PlusCircle className="size-4" />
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

      {mobileOpen ? (
        <div id="mobile-menu" className="container-page mt-2 lg:hidden">
          <div className="rounded-[24px] border border-line bg-white p-3 shadow-xl">
            <nav aria-label="Mobile primary" className="grid gap-1">
              {[...navItems, { label: 'Latest updates', to: '/blog' }].map((item) => (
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
        </div>
      ) : null}
    </header>
  )
}
