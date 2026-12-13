import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function SectionHeading({
  icon: Icon,
  eyebrow,
  title,
  copy,
  align = 'center',
  className,
  children,
}: {
  icon: LucideIcon
  eyebrow?: string
  title: ReactNode
  copy?: ReactNode
  align?: 'center' | 'left'
  className?: string
  children?: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex flex-col gap-5',
        align === 'center' ? 'items-center text-center' : 'items-start text-left',
        className,
      )}
    >
      <span className="grid size-12 place-items-center rounded-2xl border border-line bg-white text-ink shadow-[0_2px_10px_-6px_rgba(9,9,11,0.2)]">
        <Icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
      </span>
      {eyebrow ? (
        <span className="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
          {eyebrow}
        </span>
      ) : null}
      <h2
        className={cn(
          'max-w-3xl text-[34px] font-semibold leading-[1.12] sm:text-[42px] lg:text-[50px]',
          align === 'center' ? 'mx-auto' : '',
        )}
      >
        {title}
      </h2>
      {copy ? (
        <p
          className={cn(
            'max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base',
            align === 'center' ? 'mx-auto' : '',
          )}
        >
          {copy}
        </p>
      ) : null}
      {children}
    </div>
  )
}
