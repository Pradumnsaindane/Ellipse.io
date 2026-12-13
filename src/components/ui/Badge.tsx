import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function Badge({
  children,
  variant = 'panel',
  className,
}: {
  children: ReactNode
  variant?: 'panel' | 'dark' | 'outline' | 'green' | 'amber' | 'danger'
  className?: string
}) {
  const variants = {
    panel: 'bg-panel text-ink',
    dark: 'bg-ink text-white',
    outline: 'border border-line bg-white text-muted',
    green: 'bg-emerald-50 text-emerald-700',
    amber: 'bg-amber-50 text-amber-700',
    danger: 'bg-red-50 text-red-700',
  }
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none',
        variants[variant],
        className,
      )}
    >
      {children}
    </span>
  )
}
