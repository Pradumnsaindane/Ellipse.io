import { ArrowLeft, BadgeCheck, Sparkles } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import team from '@/assets/people/team.jpg'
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
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-[#0b1f2a] lg:block">
        <img
          src={team}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 size-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-linear-to-t from-[#07141c] via-[#07141c]/60 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Link to="/" className="inline-flex w-fit items-center gap-2 text-white/80 hover:text-white">
            <ArrowLeft className="size-4" />
            <span className="text-xs font-medium">Back to Ellipse</span>
          </Link>
          <div className="max-w-md">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/80 backdrop-blur">
              <Sparkles className="size-3" />
              The startup network
            </span>
            <blockquote className="mt-5 font-display text-[34px] font-semibold leading-[1.1] tracking-[-0.04em] text-white">
              “Ellipse is where the next generation of companies gets discovered.”
            </blockquote>
            <div className="mt-6 flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-full bg-white/15 text-xs font-semibold text-white">
                MC
              </span>
              <div>
                <p className="text-xs font-semibold text-white">Maya Chen</p>
                <p className="text-[10px] text-white/55">Founder, Nimbus Labs</p>
              </div>
              <BadgeCheck className="ml-1 size-4 text-emerald-400" />
            </div>
          </div>
          <p className="text-[10px] text-white/35">
            Publish. Get discovered. Raise. Build what comes next.
          </p>
        </div>
      </aside>

      <main className="flex min-h-screen flex-col">
        <div className="flex items-center justify-between px-5 py-5 sm:px-8">
          <Logo />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted hover:text-ink lg:hidden"
          >
            <ArrowLeft className="size-3.5" />
            Home
          </Link>
        </div>
        <div className="flex flex-1 items-center justify-center px-5 pb-14 sm:px-8">
          <div className="w-full max-w-[400px]">
            <h1 className="text-[30px] font-semibold tracking-[-0.04em] sm:text-[34px]">{title}</h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{subtitle}</p>
            <div className="mt-7">{children}</div>
            {footer ? <div className="mt-6">{footer}</div> : null}
          </div>
        </div>
      </main>
    </div>
  )
}
