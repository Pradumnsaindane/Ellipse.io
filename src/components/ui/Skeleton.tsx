import { cn } from '@/lib/cn'

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-xl bg-panel-2', className)} aria-hidden="true" />
}

export function PageSpinner({ className }: { className?: string }) {
  return (
    <div className={cn('flex min-h-[40vh] items-center justify-center', className)}>
      <span
        className="size-8 animate-spin rounded-full border-2 border-line border-t-ink"
        role="status"
        aria-label="Loading"
      />
    </div>
  )
}
