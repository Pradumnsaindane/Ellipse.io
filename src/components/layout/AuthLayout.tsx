import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { AuthShowcase } from '@/components/auth/AuthShowcase'
import { Logo } from '@/components/ui/Logo'

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string
  subtitle: string
  children: ReactNode
  footer?: ReactNode
}) {
  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.08fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#07141c] lg:block">
        <AuthShowcase />
      </aside>

      <main className="relative flex min-h-screen flex-col overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-[radial-gradient(ellipse_at_top,rgba(11,107,122,0.08),transparent_65%)]"
          aria-hidden="true"
        />
        <div className="relative flex items-center justify-between px-5 py-5 sm:px-8">
          <Logo />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink lg:hidden"
          >
            <ArrowLeft className="size-3.5" />
            Home
          </Link>
          <Link
            to="/explore"
            className="hidden items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink sm:inline-flex"
          >
            Explore startups
            <ArrowLeft className="size-3.5 rotate-180" />
          </Link>
        </div>

        <div className="relative flex flex-1 items-center justify-center px-5 pb-10 pt-4 sm:px-8 sm:pb-14">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[30px] font-semibold tracking-[-0.04em] sm:text-[34px]">{title}</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{subtitle}</p>
            <div className="mt-7">{children}</div>
            {footer ? <div className="mt-6">{footer}</div> : null}
          </div>
        </div>

        <div className="relative px-5 pb-8 sm:px-8 lg:hidden">
          <div className="mx-auto max-w-[520px] overflow-hidden rounded-[24px] bg-[#07141c]">
            <AuthShowcase compact />
          </div>
        </div>
      </main>
    </div>
  )
}
