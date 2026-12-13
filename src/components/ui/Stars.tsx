import { Star } from 'lucide-react'
import { cn } from '@/lib/cn'

export function Stars({
  count = 5,
  size = 14,
  className,
}: {
  count?: number
  size?: number
  className?: string
}) {
  return (
    <span className={cn('inline-flex items-center gap-0.5', className)} aria-label={`${count} out of 5 stars`}>
      {Array.from({ length: 5 }).map((_, index) => (
        <Star
          key={index}
          size={size}
          strokeWidth={1.5}
          className={index < count ? 'fill-amber-400 text-amber-400' : 'fill-panel text-panel-2'}
          aria-hidden="true"
        />
      ))}
    </span>
  )
}
